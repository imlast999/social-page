#!/usr/bin/env python3
"""Push live LastEdge VPS service uptimes to the social-page telemetry endpoint.

Uses only the Python standard library. Reads configuration from environment
variables:
  - LASTEDGE_TELEMETRY_URL    (e.g. https://imlast999.is-a.dev/api/lastedge-uptime)
  - LASTEDGE_TELEMETRY_SECRET (shared bearer secret matching Vercel env)
  - LASTEDGE_TELEMETRY_HOST   (optional, defaults to "lastedge-vps")
"""

from __future__ import annotations

import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from typing import Any


HEALTH_HOST = os.environ.get("LASTEDGE_HEALTH_HOST", "127.0.0.1").strip() or "127.0.0.1"

HEALTH_ENDPOINTS: list[tuple[str, str]] = [
    ("engine-mt5", f"http://{HEALTH_HOST}:8081/api/health"),
    ("app-j2t", f"http://{HEALTH_HOST}:8080/api/health"),
    ("lab-j2t", f"http://{HEALTH_HOST}:8082/api/health"),
]

# Fallback process patterns when supervisorctl is not in PATH or lacks permission.
PROCESS_MATCHERS: list[tuple[str, str]] = [
    ("engine-mt5", r"engine|run_multi\.py|main\.py"),
    ("app-j2t", r"uvicorn.*app|lastedge.*app"),
    ("lab-j2t", r"lab|strategy_lab"),
    ("wine-watchdog", r"wine|watchdog|terminal64\.exe"),
    ("backup-j2t", r"backup"),
]


def _probe_health(url: str, timeout: float = 2.0) -> dict[str, Any] | None:
    try:
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            data = json.loads(resp.read().decode("utf-8"))
            return data if isinstance(data, dict) else None
    except Exception:
        return None


def _extract_uptime_seconds(payload: dict[str, Any]) -> int | None:
    for key in ("uptime_seconds", "uptime"):
        val = payload.get(key)
        if isinstance(val, (int, float)) and val >= 0:
            return int(val)
    proc = payload.get("process")
    if isinstance(proc, dict):
        val = proc.get("uptime_seconds")
        if isinstance(val, (int, float)) and val >= 0:
            return int(val)
    health = payload.get("health")
    if isinstance(health, dict):
        return _extract_uptime_seconds(health)
    return None


def _parse_supervisor_uptime(text: str) -> dict[str, tuple[str, int | None]]:
    """Parse `supervisorctl status` output lines into {name: (status, uptime_seconds)}."""
    results: dict[str, tuple[str, int | None]] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        parts = line.split(None, 2)
        if len(parts) < 2:
            continue
        name, raw_state = parts[0], parts[1].upper()
        rest = parts[2] if len(parts) > 2 else ""

        if raw_state == "RUNNING":
            status = "RUNNING"
        elif raw_state in ("STOPPED", "EXITED", "FATAL"):
            status = "STOPPED"
        elif raw_state in ("STARTING", "BACKOFF", "STOPPING"):
            status = "DEGRADED"
        else:
            status = "UNKNOWN"

        uptime_sec: int | None = None
        m_days = re.search(r"uptime\s+(\d+)\s+days?,\s+(\d+):(\d{2}):(\d{2})", rest)
        m_hms = re.search(r"uptime\s+(\d+):(\d{2}):(\d{2})", rest)
        if m_days:
            d, h, m, s = (int(x) for x in m_days.groups())
            uptime_sec = d * 86400 + h * 3600 + m * 60 + s
        elif m_hms:
            h, m, s = (int(x) for x in m_hms.groups())
            uptime_sec = h * 3600 + m * 60 + s

        results[name] = (status, uptime_sec)
    return results


def _read_supervisorctl() -> dict[str, tuple[str, int | None]]:
    ssh_target = os.environ.get("LASTEDGE_SSH_TARGET", "").strip()
    sup_cmd = os.environ.get("LASTEDGE_SUPERVISORCTL_CMD", "supervisorctl status").strip() or "supervisorctl status"

    if ssh_target:
        try:
            proc = subprocess.run(
                ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=4", ssh_target, sup_cmd],
                capture_output=True,
                text=True,
                timeout=8,
                check=False,
            )
            if proc.stdout:
                return _parse_supervisor_uptime(proc.stdout)
        except Exception:
            pass

    exe = shutil.which("supervisorctl") or "/usr/bin/supervisorctl"
    if not os.path.exists(exe):
        return {}
    try:
        proc = subprocess.run(
            [exe, "status"],
            capture_output=True,
            text=True,
            timeout=3,
            check=False,
        )
        if proc.stdout:
            return _parse_supervisor_uptime(proc.stdout)
    except Exception:
        pass
    return {}


def _read_ps_etimes() -> list[tuple[int, str]]:
    try:
        proc = subprocess.run(
            ["ps", "-eo", "etimes,args", "--no-headers"],
            capture_output=True,
            text=True,
            timeout=3,
            check=False,
        )
        rows: list[tuple[int, str]] = []
        for line in proc.stdout.splitlines():
            stripped = line.strip()
            if not stripped:
                continue
            parts = stripped.split(None, 1)
            if len(parts) == 2 and parts[0].isdigit():
                rows.append((int(parts[0]), parts[1]))
        return rows
    except Exception:
        return []


def collect_services() -> list[dict[str, Any]]:
    sup = _read_supervisorctl()
    services_by_name: dict[str, dict[str, Any]] = {}

    for name, (status, uptime_sec) in sup.items():
        services_by_name[name] = {
            "name": name,
            "status": status,
            "uptime_seconds": uptime_sec,
        }

    for name, url in HEALTH_ENDPOINTS:
        health = _probe_health(url)
        if health is None:
            continue
        uptime_sec = _extract_uptime_seconds(health)
        existing = services_by_name.get(name, {"name": name, "status": "RUNNING", "uptime_seconds": None})
        existing["status"] = "RUNNING"
        if uptime_sec is not None:
            existing["uptime_seconds"] = uptime_sec
        services_by_name[name] = existing

    if not services_by_name:
        ps_rows = _read_ps_etimes()
        for name, pattern in PROCESS_MATCHERS:
            regex = re.compile(pattern, re.IGNORECASE)
            matches = [etimes for etimes, args in ps_rows if regex.search(args) and "push_lastedge_uptime" not in args]
            if matches:
                services_by_name[name] = {
                    "name": name,
                    "status": "RUNNING",
                    "uptime_seconds": max(matches),
                }

    return list(services_by_name.values())[:16]


def push_snapshot(url: str, secret: str, host: str) -> int:
    payload = {
        "host": host,
        "updated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "services": collect_services(),
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {secret}",
            "User-Agent": "lastedge-uptime-pusher/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return int(resp.status)


def main() -> int:
    url = os.environ.get("LASTEDGE_TELEMETRY_URL", "https://imlast999.is-a.dev/api/lastedge-uptime").strip()
    secret = os.environ.get("LASTEDGE_TELEMETRY_SECRET", "").strip()
    host = os.environ.get("LASTEDGE_TELEMETRY_HOST", "lastedge-vps").strip() or "lastedge-vps"

    if not secret:
        print("Error: LASTEDGE_TELEMETRY_SECRET is not set.", file=sys.stderr)
        return 2

    try:
        status = push_snapshot(url, secret, host)
        print(f"OK ({status}) -> {url}")
        return 0
    except urllib.error.HTTPError as exc:
        print(f"HTTP {exc.code}: {exc.read().decode('utf-8', errors='replace')}", file=sys.stderr)
        return 1
    except Exception as exc:
        print(f"Push failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

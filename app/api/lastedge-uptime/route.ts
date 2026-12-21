import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export interface ServiceUptime {
  name: string
  status: 'RUNNING' | 'STOPPED' | 'DEGRADED' | 'UNKNOWN'
  uptime_seconds: number
}

export interface UptimeSnapshot {
  host: string
  updated_at: string
  services: ServiceUptime[]
}

const REDIS_KEY = 'lastedge:vps:uptime:v1'
const GIST_FILENAME = 'lastedge_uptime.json'
const STALE_AFTER_MS = 180_000

// Local dev / single-instance fallback when neither KV/Redis nor Gist is configured
let memoryFallback: UptimeSnapshot | null = null

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ab.length !== bb.length) return false
  return crypto.timingSafeEqual(ab, bb)
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  if (url && token) return { url: url.replace(/\/+$/, ''), token }
  return null
}

function getGistConfig(): { id: string; token: string } | null {
  const id = process.env.GITHUB_GIST_ID
  const token = process.env.GITHUB_GIST_TOKEN
  if (id && token) return { id, token }
  return null
}

async function saveSnapshot(snap: UptimeSnapshot): Promise<'redis' | 'gist' | 'memory'> {
  const redis = getRedisConfig()
  if (redis) {
    const res = await fetch(`${redis.url}/set/${encodeURIComponent(REDIS_KEY)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(snap)),
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`Redis SET failed (${res.status})`)
    return 'redis'
  }

  const gist = getGistConfig()
  if (gist) {
    const res = await fetch(`https://api.github.com/gists/${gist.id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${gist.token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        files: { [GIST_FILENAME]: { content: JSON.stringify(snap, null, 2) } },
      }),
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`Gist PATCH failed (${res.status})`)
    return 'gist'
  }

  memoryFallback = snap
  return 'memory'
}

async function loadSnapshot(): Promise<{ snapshot: UptimeSnapshot | null; store: 'redis' | 'gist' | 'memory' }> {
  const redis = getRedisConfig()
  if (redis) {
    const res = await fetch(`${redis.url}/get/${encodeURIComponent(REDIS_KEY)}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`Redis GET failed (${res.status})`)
    const data = (await res.json()) as { result?: string | null }
    if (!data.result) return { snapshot: null, store: 'redis' }
    return { snapshot: JSON.parse(data.result) as UptimeSnapshot, store: 'redis' }
  }

  const gist = getGistConfig()
  if (gist) {
    const res = await fetch(`https://api.github.com/gists/${gist.id}`, {
      headers: {
        Authorization: `Bearer ${gist.token}`,
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`Gist GET failed (${res.status})`)
    const data = (await res.json()) as { files?: Record<string, { content?: string }> }
    const raw = data.files?.[GIST_FILENAME]?.content
    if (!raw) return { snapshot: null, store: 'gist' }
    return { snapshot: JSON.parse(raw) as UptimeSnapshot, store: 'gist' }
  }

  return { snapshot: memoryFallback, store: 'memory' }
}

const VALID_STATUS = new Set(['RUNNING', 'STOPPED', 'DEGRADED', 'UNKNOWN'])

function sanitizePayload(body: unknown): UptimeSnapshot | null {
  if (!body || typeof body !== 'object') return null
  const raw = body as Record<string, unknown>
  if (!Array.isArray(raw.services)) return null

  const services: ServiceUptime[] = []
  for (const item of raw.services.slice(0, 16)) {
    if (!item || typeof item !== 'object') continue
    const s = item as Record<string, unknown>
    const name = typeof s.name === 'string' ? s.name.trim().slice(0, 48) : ''
    if (!name || !/^[a-zA-Z0-9._-]+$/.test(name)) continue
    const statusRaw = typeof s.status === 'string' ? s.status.toUpperCase() : 'UNKNOWN'
    const status = (VALID_STATUS.has(statusRaw) ? statusRaw : 'UNKNOWN') as ServiceUptime['status']
    const uptime = typeof s.uptime_seconds === 'number' && Number.isFinite(s.uptime_seconds) && s.uptime_seconds >= 0
      ? Math.floor(s.uptime_seconds)
      : 0
    services.push({ name, status, uptime_seconds: uptime })
  }

  const host = typeof raw.host === 'string' && raw.host.trim()
    ? raw.host.trim().slice(0, 48)
    : 'lastedge-vps'
  const updatedAt = typeof raw.updated_at === 'string' && !Number.isNaN(Date.parse(raw.updated_at))
    ? new Date(raw.updated_at).toISOString()
    : new Date().toISOString()

  return { host, updated_at: updatedAt, services }
}

const ALLOWED_CORS_ORIGINS = new Set([
  'https://imlast999.github.io',
  'https://imlast999.is-a.dev',
])

function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin') || ''
  const headers: Record<string, string> = { 'Cache-Control': 'no-store, max-age=0' }
  if (ALLOWED_CORS_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
    headers['Vary'] = 'Origin'
  }
  return headers
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) })
}

export async function GET(req: NextRequest) {
  const headers = corsHeaders(req)
  try {
    const { snapshot, store } = await loadSnapshot()
    if (!snapshot) {
      return NextResponse.json(
        { ok: true, configured: store !== 'memory', stale: true, snapshot: null },
        { status: 200, headers },
      )
    }
    const ageMs = Math.max(0, Date.now() - Date.parse(snapshot.updated_at))
    return NextResponse.json(
      {
        ok: true,
        configured: true,
        stale: ageMs > STALE_AFTER_MS,
        age_seconds: Math.floor(ageMs / 1000),
        snapshot,
      },
      { status: 200, headers },
    )
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Telemetry read failed' },
      { status: 500, headers },
    )
  }
}

export async function POST(req: NextRequest) {
  const secret = process.env.LASTEDGE_TELEMETRY_SECRET
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'LASTEDGE_TELEMETRY_SECRET is not configured' },
      { status: 503 },
    )
  }

  const auth = req.headers.get('authorization') || ''
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  const headerSecret = (req.headers.get('x-lastedge-telemetry-secret') || '').trim()
  const provided = bearer || headerSecret
  if (!provided || !safeEqual(provided, secret)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 })
  }

  const snap = sanitizePayload(body)
  if (!snap) {
    return NextResponse.json({ ok: false, error: 'Invalid telemetry payload' }, { status: 400 })
  }

  try {
    const store = await saveSnapshot(snap)
    return NextResponse.json({ ok: true, store, services: snap.services.length })
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Telemetry write failed' },
      { status: 500 },
    )
  }
}

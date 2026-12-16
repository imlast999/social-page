'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { VipFogOverlay } from '../components/VipFogOverlay'

interface UptimeService {
  name: string
  status: string
  uptime_seconds: number | null
}

interface UptimeResponse {
  ok: boolean
  configured?: boolean
  stale?: boolean
  age_seconds?: number | null
  snapshot?: {
    host: string
    updated_at: string
    services: UptimeService[]
  } | null
}

function formatDuration(totalSeconds: number | null | undefined): string {
  if (typeof totalSeconds !== 'number' || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return 'online'
  }
  const s = Math.floor(totalSeconds)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const parts: string[] = []
  if (d > 0) parts.push(`${d}d`)
  if (h > 0 || d > 0) parts.push(`${h}h`)
  if (m > 0 || h > 0 || d > 0) parts.push(`${m}m`)
  parts.push(`${sec}s`)
  return parts.join(' ')
}

const LASTEDGE_STATUS = {
  asOf: '11 December 2026',
  incubationStart: '2026-11-18',
  incubationPairs: 'H-023 (BTC) + H-026 (gold)',
  incubationAccount: 'Just2Trade demo account (J2T stack)',
  validatedStrategies: 0,
  realMoney: 'None anywhere',
  ctraderState: 'Connector complete & tested offline; app registration and demo account pending',
  linuxBootState: 'MT5 under Wine 11 + RPyC bridge on Debian 13 (headless); boot persistence via entrypoint.sh still needs a one-time root install by co-dev',
  mobileAppPackage: 'com.lastedge.app',
  mobileAppVersion: 'v1.1.297',
  challengeState: 'Paused until at least one strategy per pair passes validation',
} as const

const MONOREPO_PARTS = [
  {
    dir: 'lab/',
    name: 'Strategy Lab',
    role: 'Researches & validates',
    summary:
      'Six Pillars v2 suite, exit policies, fast vectorbt screening, and research logs.',
    detail:
      'Read-only hypothesis tracker (GET /api/research/tracker). Lab research write routes on the App return 405 VIEW_ONLY.',
  },
  {
    dir: 'engine/',
    name: 'Trading Engine',
    role: 'Executes only what passes',
    summary:
      'Execution, risk safeguards, shared signal gate, and broker adapters (MT5 / cTrader / sim).',
    detail:
      'Runs isolated mini-bots across MT5 and cTrader accounts from one .env via engine/run_multi.py (ACCOUNTS=ACC1,ACC3 · ACC1..ACC4 .env format).',
  },
  {
    dir: 'app/',
    name: 'LastEdge App',
    role: 'Monitors & shows status',
    summary:
      'Web control dashboard, Telegram/Discord bots, and the Android mobile client.',
    detail:
      'Control plane binds to localhost by default. Lab tab in both the web dashboard and mobile app is view-only.',
  },
]

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Written hypothesis + data sheet',
    summary:
      'Every candidate begins with a written hypothesis, a data sheet specifying timeframes and indicators, and a fixed trial budget.',
  },
  {
    step: '02',
    title: 'Fast screening (vectorbt)',
    summary:
      'Rapid initial screening in a vectorbt environment with transaction costs included and metrics evaluated in R.',
  },
  {
    step: '03',
    title: 'Six Pillars v2 (live-faithful)',
    summary:
      'Full validation using the engine signal gate, closed-bar policy, and real costs — with every single trial counted in the trial ledger.',
  },
  {
    step: '04',
    title: 'Locked 6-month hold-out',
    summary:
      'A locked 6-month out-of-sample hold-out (locked after 2026-05-13 17:00 UTC) that is opened once.',
  },
  {
    step: '05',
    title: 'Independent second opinion',
    summary:
      'An independent second opinion on simple strategies before any promotion decision is considered.',
  },
  {
    step: '06',
    title: 'Engine parity & promotion',
    summary:
      'Promotion happens only after all prior steps pass, and only if the exact exit policy already exists in the Engine.',
  },
]

const SIX_PILLAR_CARDS = [
  {
    id: '01',
    name: 'Edge-Origin Pillar',
    status: 'NAMED IN README',
    summary:
      'Explicitly named in the Six Pillars 2.1.0 suite. Verifies that a strategy has a documented, structural edge origin rather than accidental curve-fitting.',
  },
  {
    id: '02',
    name: 'Walk-Forward',
    status: 'TRIAL LEDGER',
    summary:
      'Out-of-sample walk-forward validation with walk-forward efficiency (WFE).',
  },
  {
    id: '03',
    name: 'Overfitting',
    status: 'LIVE-FAITHFUL GATE',
    summary:
      'Deflated Sharpe Ratio + PBO with every trial counted in the trial ledger.',
  },
  {
    id: '04',
    name: 'Payoff & Friction',
    status: 'PLANTED-EDGE SELF-TEST',
    summary:
      'Cost sensitivity — spread, commission and slippage applied to the payoff.',
  },
  {
    id: '05',
    name: 'Regimes',
    status: 'LOCKED HOLD-OUT',
    summary:
      'Regime and out-of-period stress testing.',
  },
  {
    id: '06',
    name: 'Edge Origin & Robustness',
    status: 'HASHED VERDICT',
    summary:
      'Entries tested against 500 random entries, exit-parameter plateau, and MFE capture.',
  },
]

const PLATFORM_ROWS = [
  {
    aspect: 'Process manager',
    windows: 'None shipped (install.ps1 prints example pm2 / scheduled-task commands)',
    linux: 'supervisord',
  },
  {
    aspect: 'MT5 access',
    windows: 'Native MetaTrader5 Python API',
    linux: 'MT5 under Wine 11 + RPyC bridge (MetaTrader5 shim)',
  },
  {
    aspect: 'cTrader',
    windows: 'Open API (native)',
    linux: 'Open API (native)',
  },
  {
    aspect: 'Installer',
    windows: '.\\install.ps1 (PowerShell 5.1+)',
    linux: './install.sh',
  },
  {
    aspect: 'Deployment files',
    windows: 'deploy/windows/ (planned)',
    linux: 'engine/deploy/linux/',
  },
]

const FAQ_ITEMS = [
  {
    q: 'Is LastEdge trading real money?',
    a: 'No. There is no real-money trading anywhere. H-023 (BTC) and H-026 (gold) run only as a pre-registered demo incubation on a Just2Trade demo account.',
  },
  {
    q: 'Has any strategy passed validation?',
    a: `Not yet, as of ${LASTEDGE_STATUS.asOf}. Every strategy tested on long UTC history (catalogue, public examples, and 2026-11 hypotheses) was REJECTED by Six Pillars 2.1.0 because apparent edges were regime-specific to 2023–26.`,
  },
  {
    q: 'Why publish a project with zero validated strategies?',
    a: 'Because the point is the validation process, not a winning backtest. Publishing the architecture and the 0/75 false-positive validation gate keeps the engineering honest until an edge survives long history.',
  },
  {
    q: 'Can I try it?',
    a: 'You can inspect the public repositories (LastEdge, Trading Engine, Strategy Lab, and LastEdge App) or check the Android client on Google Play (com.lastedge.app). Note that the mobile client source is closed in the public repos and private strategies are not included.',
  },
  {
    q: 'Is this financial advice?',
    a: 'No. LastEdge is a research and engineering project. Nothing on this page is financial advice, and demo results are not live results.',
  },
]

const PUBLIC_LINKS = [
  { label: 'LastEdge Umbrella', href: 'https://github.com/imlast999/LastEdge' },
  { label: 'Strategy Lab', href: 'https://github.com/imlast999/lastedge-strategy-lab' },
  { label: 'Trading Engine', href: 'https://github.com/imlast999/lastedge-trading-engine' },
  { label: 'LastEdge App', href: 'https://github.com/imlast999/lastedge-app' },
  {
    label: 'Google Play (com.lastedge.app)',
    href: 'https://play.google.com/store/apps/details?id=com.lastedge.app',
  },
]

const VIP_SIGNALS_ENABLED = process.env.NEXT_PUBLIC_VIP_SIGNALS_ENABLED === 'true'

export default function LastEdgePage() {
  const [activeStep, setActiveStep] = useState(0)
  const [uptime, setUptime] = useState<UptimeResponse | null>(null)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly')

  const handleVipCheckout = async () => {
    if (!VIP_SIGNALS_ENABLED || checkoutLoading) return
    setCheckoutLoading(true)
    setCheckoutError(null)
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: selectedPlan }),
      })
      const data = await res.json()
      if (res.ok && data?.url) {
        window.location.href = data.url
        return
      }
      setCheckoutError(data?.error || 'Could not start Stripe checkout.')
    } catch {
      setCheckoutError('Network error starting checkout.')
    } finally {
      setCheckoutLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    const loadUptime = async () => {
      try {
        const res = await fetch('/api/lastedge-uptime', { cache: 'no-store' })
        if (!res.ok) return
        const data = (await res.json()) as UptimeResponse
        if (!cancelled) setUptime(data)
      } catch {
        // Ignore transient fetch errors; keep previous snapshot if any
      }
    }
    loadUptime()
    const timer = setInterval(loadUptime, 60_000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return (
    <main className="min-h-screen w-full bg-[#08080c] text-[#ededed] relative overflow-x-clip antialiased pb-20">
      {/* Subtle Cyber Grid */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-cyber-grid opacity-30" />
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[640px] h-[280px] bg-emerald-500/10 rounded-full blur-[150px]" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14 animate-page-fade-in">
        {/* Top Bar */}
        <header className="flex items-center justify-between border-b border-zinc-800 pb-4 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-2.5 h-2.5 bg-emerald-400 shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.7)]" />
            <span className="font-mono text-xs sm:text-sm text-zinc-300 truncate">
              imlast999 / <span className="text-emerald-400 font-semibold">lastedge</span>
            </span>
          </div>

          <Link
            href="/"
            className="px-3.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 hover:border-emerald-500/60 text-zinc-200 hover:text-emerald-300 font-mono text-xs tracking-wider transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            ← home
          </Link>
        </header>

        {/* ================================================================ */}
        {/* 1. HERO — "Research. Validate. Execute."                         */}
        {/* ================================================================ */}
        <section className="space-y-6">
          <div className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-400">
              QUANTITATIVE SYSTEMS / ALGO TRADING
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              LastEdge
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 max-w-2xl leading-relaxed">
              A research-first quantitative trading ecosystem for MetaTrader 5, built to build,
              validate, and deploy systematic strategies — not to promise returns.
            </p>
            <p className="text-xs font-mono text-zinc-400 max-w-2xl leading-relaxed">
              LastEdge-Linux is a provisional working repository; the clean, organized version is
              uploaded to the original public repositories only when ready.
            </p>
          </div>

          {/* Banner */}
          <div
            className="relative w-full overflow-hidden rounded-xl border border-zinc-800 bg-[#111516] shadow-xl animate-page-fade-in"
            style={{ animationDelay: '100ms' }}
          >
            <Image
              src="/images/cf6d6e13-82b4-432e-b276-36620e8c4036.png"
              alt="LastEdge — Research. Validate. Execute."
              width={1200}
              height={492}
              priority
              className="w-full h-auto object-contain block"
            />
          </div>

          {/* Terminal Status Panel */}
          <div
            className="relative rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden shadow-xl animate-page-fade-in"
            style={{ animationDelay: '180ms' }}
          >
            <div className="terminal-scanlines pointer-events-none absolute inset-0 opacity-25" />
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-black/60 font-mono text-[11px] text-zinc-400">
              <span>lastedge-linux — status</span>
              <span className="text-emerald-400">as of {LASTEDGE_STATUS.asOf}</span>
            </div>
            <div className="p-4 font-mono text-xs sm:text-sm space-y-1.5 relative z-10 overflow-x-auto">
              <div className="text-zinc-200 flex items-center gap-2">
                <span className="text-emerald-400 select-none">$</span>
                <span>lastedge --status</span>
              </div>
              <div className="text-zinc-400">
                demo: H-023 BTC + H-026 XAU · validated strategies: 0 · real money: none
              </div>
              <div className="text-zinc-400">
                vps uptime:{' '}
                {uptime?.snapshot?.services?.length ? (
                  <>
                    <span className={uptime.stale ? 'text-amber-400' : 'text-emerald-400'}>
                      {uptime.stale ? 'STALE' : 'LIVE'}
                    </span>
                    {' · '}
                    {uptime.snapshot.services
                      .map((svc) => `${svc.name} (${formatDuration(svc.uptime_seconds)})`)
                      .join(' · ')}
                  </>
                ) : (
                  <span className="text-zinc-500">checking telemetry...</span>
                )}
                <span className="inline-block w-2 h-3.5 bg-emerald-400 ml-1.5 align-middle animate-terminal-cursor motion-reduce:animate-none" />
              </div>
            </div>
          </div>

          {/* Hero CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#public-repos"
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-xs font-semibold tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              View public repos
            </a>
            <a
              href="https://play.google.com/store/apps/details?id=com.lastedge.app"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-900 text-zinc-200 font-mono text-xs tracking-wider border border-zinc-700 hover:border-zinc-500 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              Get the Android app
            </a>
          </div>

          {/* Section Jump Navigation */}
          <nav aria-label="LastEdge sections" className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-900 font-mono text-xs">
            <span className="text-zinc-500 mr-1">jump:</span>
            {[
              { href: '#pipeline', label: 'pipeline' },
              { href: '#pillars', label: 'six pillars' },
              { href: '#status', label: 'live status' },
              { href: '#faq', label: 'faq' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-2.5 py-1 rounded bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-zinc-300 hover:text-emerald-300 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </section>

        {/* ================================================================ */}
        {/* 2. WHAT IT IS — three parts, one system                          */}
        {/* ================================================================ */}
        <section id="overview" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              MONOREPO ARCHITECTURE
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Three parts, one system
            </h2>
            <p className="text-sm text-zinc-400 max-w-2xl">
              Lab researches and validates, Engine executes only what passes, and App monitors
              and shows status.
            </p>
          </div>

          {/* Visual flow */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {MONOREPO_PARTS.map((part, idx) => (
              <div
                key={part.dir}
                className="relative p-5 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                      {part.dir}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider">
                      0{idx + 1} {'//'} {part.role}
                    </span>
                  </div>
                  <h3 className="text-lg font-medium text-white">{part.name}</h3>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {part.summary}
                  </p>
                </div>
                <p className="text-[11px] font-mono text-zinc-500 pt-3 border-t border-zinc-900 leading-relaxed">
                  {part.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800 font-mono text-xs text-zinc-400 leading-relaxed">
            <span className="text-emerald-400 font-semibold">Private strategies isolation:</span>{' '}
            Private strategies are not stored in <code className="text-zinc-200">LastEdge-Linux</code>.
            They live in a separate private strategies repository and are copied into{' '}
            <code className="text-zinc-200">engine/strategies/</code> and{' '}
            <code className="text-zinc-200">lab/strategies/</code> locally (gitignored).
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. HOW A STRATEGY EARNS THE RIGHT TO RUN — the pipeline          */}
        {/* ================================================================ */}
        <section id="pipeline" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              LAB/DOCS/STRATEGY_RESEARCH_PROTOCOL.MD
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              How a strategy earns the right to run
            </h2>
            <p className="text-sm text-zinc-400 max-w-2xl">
              Every new or changed strategy must pass all six research steps in order.
            </p>
          </div>

          {/* Interactive Stepper */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="tablist" aria-label="Strategy research pipeline steps">
              {PIPELINE_STEPS.map((item, idx) => {
                const isSelected = activeStep === idx
                return (
                  <button
                    key={item.step}
                    id={`pipeline-tab-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls="pipeline-tabpanel"
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveStep(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                        e.preventDefault()
                        const next = (idx + 1) % PIPELINE_STEPS.length
                        setActiveStep(next)
                        document.getElementById(`pipeline-tab-${next}`)?.focus()
                      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                        e.preventDefault()
                        const prev = (idx - 1 + PIPELINE_STEPS.length) % PIPELINE_STEPS.length
                        setActiveStep(prev)
                        document.getElementById(`pipeline-tab-${prev}`)?.focus()
                      }
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/60 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <div className="font-mono text-[11px] uppercase tracking-widest text-emerald-400 mb-1">
                      Step {item.step}
                    </div>
                    <div className="text-xs sm:text-sm font-medium leading-snug">
                      {item.title}
                    </div>
                  </button>
                )
              })}
            </div>

            <div
              id="pipeline-tabpanel"
              role="tabpanel"
              aria-labelledby={`pipeline-tab-${activeStep}`}
              className="lg:col-span-5 p-5 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <span className="font-mono text-xs text-emerald-400 uppercase tracking-widest">
                  Stage {PIPELINE_STEPS[activeStep].step} / 06
                </span>
                <h3 className="text-xl font-medium text-white">
                  {PIPELINE_STEPS[activeStep].title}
                </h3>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {PIPELINE_STEPS[activeStep].summary}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-zinc-900 font-mono text-[11px] text-zinc-500">
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                  disabled={activeStep === 0}
                  className="hover:text-zinc-200 disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                  prev
                </button>
                <span>{activeStep + 1} of 6</span>
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => Math.min(PIPELINE_STEPS.length - 1, s + 1))}
                  disabled={activeStep === PIPELINE_STEPS.length - 1}
                  className="hover:text-zinc-200 disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                  next
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs sm:text-sm text-zinc-300 leading-relaxed">
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-400 mr-2">
              Live-faithful means:
            </span>
            The Engine and Lab share the signal gate, strategy-config merge, closed-bar policy,
            data requirements, and exit/cost functions.
          </div>
        </section>

        {/* ================================================================ */}
        {/* 4. SIX PILLARS 2.1.0 — the validation suite                      */}
        {/* ================================================================ */}
        <section id="pillars" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              VALIDATION SUITE
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Six Pillars 2.1.0
            </h2>
            <p className="text-sm text-zinc-400 max-w-2xl">
              6 pillars + hashed verdict, edge-origin pillar, trial ledger, and self-tested with
              planted edges (0/75 false positives).
            </p>
          </div>

          {/* Honest Headline Result */}
          <div className="p-4 rounded-xl bg-zinc-950 border border-emerald-500/40 space-y-1.5">
            <div className="font-mono text-xs uppercase tracking-wider text-emerald-400">
              Current Headline Result: None validated
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Every strategy tested (catalogue, public examples, 2026-11 hypotheses) is{' '}
              <span className="font-mono text-white">REJECTED</span> by the Six Pillars suite on
              long history; the apparent edges were regime-specific to 2023–26.
            </p>
          </div>

          {/* Six Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {SIX_PILLAR_CARDS.map((pillar) => (
              <div
                key={pillar.id}
                className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-emerald-400">#{pillar.id}</span>
                  <span className="font-mono text-[10px] px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-400">
                    {pillar.status}
                  </span>
                </div>
                <h3 className="text-sm font-medium text-white">{pillar.name}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{pillar.summary}</p>
              </div>
            ))}
          </div>

          {/* Data Note */}
          <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800 font-mono text-xs text-zinc-400 leading-relaxed">
            <span className="text-zinc-200 font-semibold">Data &amp; hold-out:</span> Long UTC
            history (EURUSD from 2010, XAUUSD from 2009, BTCEUR from 2020 — git-ignored). Hold-out
            locked after <span className="text-emerald-400">2026-05-13 17:00 UTC</span>.
          </div>
        </section>

        {/* ================================================================ */}
        {/* 5. ONE CODEBASE, TWO PLATFORMS, THREE BROKER MODES               */}
        {/* ================================================================ */}
        <section id="infra" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              PLATFORMS &amp; BROKER ABSTRACTION
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              One codebase, two platforms, three broker modes
            </h2>
            <p className="text-sm text-zinc-300 max-w-2xl leading-relaxed">
              MT5 runs natively on Windows and under Wine 11 with an RPyC bridge on a headless
              Debian 13 server; cTrader uses its native Open API on both.
            </p>
          </div>

          {/* Platform Comparison Table */}
          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-black/50 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">Layer</th>
                  <th className="py-3 px-4">Windows</th>
                  <th className="py-3 px-4">Linux (headless)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {PLATFORM_ROWS.map((row) => (
                  <tr key={row.aspect}>
                    <td className="py-3 px-4 font-mono text-xs text-emerald-400 whitespace-nowrap">
                      {row.aspect}
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{row.windows}</td>
                    <td className="py-3 px-4 text-zinc-300">{row.linux}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Broker Abstraction & Multi-Account */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="font-mono text-xs text-emerald-400">
                BROKER_BACKEND = mt5 | ctrader | sim
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                All Engine modules run on <code className="text-zinc-200">core/broker</code>,
                keeping strategy execution OS-agnostic across MetaTrader 5, cTrader, and local
                simulation.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="font-mono text-xs text-emerald-400">
                engine/run_multi.py (ACCOUNTS=ACC1,ACC3 · ACC1..ACC4 .env format)
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Runs isolated mini-bots across MT5 and cTrader accounts from a single{' '}
                <code className="text-zinc-200">.env</code> using the{' '}
                <code className="text-zinc-200">ACC1..ACC4</code> format, while root installers{' '}
                <code className="text-zinc-200">./install.sh</code> and{' '}
                <code className="text-zinc-200">.\install.ps1</code> bootstrap idempotent local
                environments in sim/dry-run mode.
              </p>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 6. HONEST STATUS — dated, not marketing                          */}
        {/* ================================================================ */}
        <section id="status" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                VERIFIED STATE
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Status as of {LASTEDGE_STATUS.asOf}
              </h2>
            </div>
            <span className="font-mono text-xs text-zinc-400">
              Dated snapshot · no live P&amp;L
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5">
              <div className="font-mono text-xs text-emerald-400">Demo incubation</div>
              <p className="text-zinc-300 leading-relaxed">
                Since {LASTEDGE_STATUS.incubationStart}: {LASTEDGE_STATUS.incubationPairs},
                pre-registered, on a {LASTEDGE_STATUS.incubationAccount}. Incubation is a forward
                test, not a promotion.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5">
              <div className="font-mono text-xs text-emerald-400">Real-money trading</div>
              <p className="text-zinc-300 leading-relaxed">
                {LASTEDGE_STATUS.realMoney}. Validated strategies: {LASTEDGE_STATUS.validatedStrategies}.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5">
              <div className="font-mono text-xs text-emerald-400">cTrader Open API</div>
              <p className="text-zinc-300 leading-relaxed">{LASTEDGE_STATUS.ctraderState}.</p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5">
              <div className="font-mono text-xs text-emerald-400">Linux boot persistence</div>
              <p className="text-zinc-300 leading-relaxed">{LASTEDGE_STATUS.linuxBootState}.</p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5">
              <div className="font-mono text-xs text-emerald-400">Mobile app</div>
              <p className="text-zinc-300 leading-relaxed">
                Published on Google Play as{' '}
                <code className="text-zinc-200">{LASTEDGE_STATUS.mobileAppPackage}</code>,{' '}
                {LASTEDGE_STATUS.mobileAppVersion} (mobile client source closed in public repos).
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5">
              <div className="font-mono text-xs text-emerald-400">60-day challenge</div>
              <p className="text-zinc-300 leading-relaxed">{LASTEDGE_STATUS.challengeState}.</p>
            </div>
            <div className="md:col-span-2 p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between gap-2 font-mono text-xs">
                <span className="text-emerald-400">Live VPS telemetry</span>
                {uptime?.snapshot ? (
                  <span className={uptime.stale ? 'text-amber-400' : 'text-emerald-400'}>
                    {uptime.stale ? 'STALE' : 'LIVE'}
                    {typeof uptime.age_seconds === 'number' ? ` · ${uptime.age_seconds}s ago` : ''}
                  </span>
                ) : (
                  <span className="text-zinc-500">LOADING</span>
                )}
              </div>
              {uptime?.snapshot?.services?.length ? (
                <ul className="space-y-1 font-mono text-xs text-zinc-300">
                  {uptime.snapshot.services.map((svc) => (
                    <li key={svc.name} className="flex items-center justify-between gap-2">
                      <span className="text-zinc-400">{svc.name}</span>
                      <span>
                        <span className={svc.status === 'RUNNING' ? 'text-emerald-400' : 'text-amber-400'}>
                          {svc.status}
                        </span>
                        {' · '}
                        <span className="text-zinc-200">{formatDuration(svc.uptime_seconds)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-zinc-400 leading-relaxed">
                  Fetching live service uptime from /api/lastedge-uptime…
                </p>
              )}
            </div>
          </div>

          {/* December 2026 Research Subsection */}
          <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h3 className="text-sm sm:text-base font-medium text-white">
                December 2026 research — portfolio H-058 + H-059 + H-066
              </h3>
              <span className="font-mono text-[11px] text-emerald-400">
                2020–2026 · fxlivecapital 1.0x
              </span>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-300 font-mono leading-relaxed list-disc pl-4">
              <li>
                3-asset portfolio: PF 1.76, max closed DD 6.26%, Monte Carlo prop breach 0.32%.
              </li>
              <li>
                H-066 (EURUSD D1): MARGINAL, score 110, 5/6 PASS (P1+P3+P4+P5+P6), PF 1.47, DSR p = 0.036.
              </li>
              <li>
                H-059 (BTCEUR H4): MARGINAL, score 90, 0 FAIL, PF 1.61.
              </li>
              <li>
                H-058 + H-059 combined: corr 0.08, PF 1.62–1.74, MC prop breach &lt;1%.
              </li>
            </ul>
            <p className="text-xs font-mono text-emerald-400 font-semibold pt-1">
              Still none validated.
            </p>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 7. SAFETY AND RELEASE MODEL                                      */}
        {/* ================================================================ */}
        <section id="safety" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              OPERATIONAL BOUNDARIES
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Safety and release model
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
              <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-400">
                Security rules
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-zinc-300 leading-relaxed list-disc pl-4">
                <li>
                  No <code className="text-zinc-200">.env</code>, credentials, broker passwords,
                  OAuth tokens, local databases (<code className="text-zinc-200">bot_state.db</code>,{' '}
                  <code className="text-zinc-200">research.db</code>), logs, or virtual
                  environments are committed.
                </li>
                <li>
                  Control plane binds to localhost by default; remote access is only through the
                  private mesh (Tailscale).
                </li>
                <li>
                  No live trading is enabled from this repository without an explicit owner
                  decision.
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
              <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-400">
                Release model (3 steps)
              </h3>
              <ol className="space-y-2 text-xs sm:text-sm text-zinc-300 leading-relaxed list-decimal pl-4">
                <li>All migration and research work happens in the private repository.</li>
                <li>
                  When the system is polished (Linux cut-over done and at least one validated
                  strategy per pair), a clean release goes to the public repositories with one free
                  validated example strategy per pair and READMEs with real, reproducible numbers
                  only.
                </li>
                <li>
                  Private strategies, research logs, verdicts of private strategies, and{' '}
                  <code className="text-zinc-200">ROADMAP.md</code> stay private.
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 7b. VIP SIGNALS TELEGRAM CHANNEL (STRIPE + SINGLE-USE INVITE)    */}
        {/* ================================================================ */}
        <section id="vip-signals" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-400">
              VIP Signals · Telegram
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Private VIP Signals Channel
            </h2>
          </div>

          <div className="relative rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden">
            {/* Underlying VIP menu (blurred & non-interactive while fogged) */}
            <div
              className={
                VIP_SIGNALS_ENABLED
                  ? 'p-6 sm:p-8 space-y-6'
                  : 'p-6 sm:p-8 space-y-6 blur-[6px] opacity-40 pointer-events-none select-none'
              }
              aria-hidden={!VIP_SIGNALS_ENABLED}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 font-mono text-[11px] text-emerald-300">
                    SINGLE-USE TELEGRAM INVITE · STRIPE CHECKOUT
                  </span>
                  <h3 className="text-xl font-semibold text-white">
                    LastEdge Private Signals Access
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
                    Automated real-time signal alerts from Six Pillars v2 validated strategies,
                    delivered directly to a private Telegram channel.
                  </p>
                </div>
                <div className="text-left sm:text-right space-y-2">
                  <div
                    className="inline-flex items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800"
                    role="group"
                    aria-label="Billing interval"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPlan('monthly')}
                      aria-pressed={selectedPlan === 'monthly'}
                      className={
                        selectedPlan === 'monthly'
                          ? 'px-3 py-1 rounded-lg bg-zinc-800 text-white font-mono text-[11px] font-semibold cursor-pointer'
                          : 'px-3 py-1 rounded-lg text-zinc-400 hover:text-zinc-200 font-mono text-[11px] cursor-pointer'
                      }
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPlan('annual')}
                      aria-pressed={selectedPlan === 'annual'}
                      className={
                        selectedPlan === 'annual'
                          ? 'px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-semibold cursor-pointer'
                          : 'px-3 py-1 rounded-lg text-zinc-400 hover:text-zinc-200 font-mono text-[11px] cursor-pointer'
                      }
                    >
                      Annual · -17%
                    </button>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-white">
                      {selectedPlan === 'annual' ? '200 €/año' : '19,99 €/mes'}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-400/90">
                      {selectedPlan === 'annual'
                        ? 'Ahorras 17% (39,88 €/año menos frente a pagar mes a mes)'
                        : 'O 200 €/año con 17% de descuento'}
                    </p>
                    <p className="font-mono text-[11px] text-zinc-400 mt-0.5">
                      1-time personal invite link per checkout
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-zinc-300">
                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800/80 space-y-1">
                  <p className="font-mono text-[11px] text-emerald-400">01 · VALIDATED ONLY</p>
                  <p className="text-zinc-400">
                    Only strategies that pass Six Pillars v2 + locked hold-out.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800/80 space-y-1">
                  <p className="font-mono text-[11px] text-emerald-400">02 · INSTANT LINK</p>
                  <p className="text-zinc-400">
                    Unique single-use Telegram invite generated automatically after payment.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800/80 space-y-1">
                  <p className="font-mono text-[11px] text-emerald-400">03 · TRANSPARENT</p>
                  <p className="text-zinc-400">
                    Entry, SL, TP, risk sizing, and full audit trail per trade.
                  </p>
                </div>
              </div>

              {checkoutError && (
                <p className="font-mono text-xs text-red-400">{checkoutError}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800/80">
                <span className="font-mono text-[11px] text-zinc-400">
                  Powered by Stripe · Single-use link bound to checkout session
                </span>
                <button
                  type="button"
                  onClick={handleVipCheckout}
                  disabled={!VIP_SIGNALS_ENABLED || checkoutLoading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-mono text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {checkoutLoading ? 'Redirecting to Stripe...' : 'Pay with Stripe & Get Link'}
                </button>
              </div>
            </div>

            {/* Fog overlay when VIP signals are not available yet */}
            {!VIP_SIGNALS_ENABLED && <VipFogOverlay />}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 8. FAQ                                                           */}
        {/* ================================================================ */}
        <section id="faq" className="space-y-6 pt-6 border-t border-zinc-800/80 scroll-mt-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              FAQ
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Direct answers
            </h2>
          </div>

          <div className="space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => (
              <details
                key={item.q}
                open={idx === 0}
                className="group rounded-xl bg-zinc-950 border border-zinc-800 open:border-zinc-700 transition-colors"
              >
                <summary className="flex items-center justify-between gap-3 p-4 text-sm font-medium text-white cursor-pointer list-none select-none focus-visible:outline-2 focus-visible:outline-emerald-400 rounded-xl">
                  <span>{item.q}</span>
                  <span className="font-mono text-xs text-zinc-400 group-open:rotate-90 transition-transform">
                    ›
                  </span>
                </summary>
                <p className="px-4 pb-4 text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 9. FOOTER CTA & DISCLAIMER                                       */}
        {/* ================================================================ */}
        <footer id="public-repos" className="space-y-6 pt-8 border-t border-zinc-800">
          <div className="flex flex-wrap gap-2.5">
            {PUBLIC_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 font-mono text-xs text-zinc-200 hover:text-emerald-300 transition-colors"
              >
                {link.label}
              </a>
            ))}
            <Link
              href="/"
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 font-mono text-xs text-white transition-colors"
            >
              Back to /
            </Link>
          </div>

          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-zinc-300">Demo broker used for backtest/demo feeds</span>
              <a
                href="https://client.fxlivecapital.com/auth?referral_code=imlast999"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 font-mono text-xs tracking-wider transition-colors"
              >
                Open free FX Live Capital demo
              </a>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Demo only — virtual funds, no deposit, no KYC requested for the demo. Referral link
              for the broker used in demo testing; not an endorsement or financial advice.
            </p>
          </div>

          <p className="text-xs font-mono text-zinc-400 leading-relaxed">
            LastEdge is a research and engineering project. Nothing on this page is financial
            advice. Demo results are not live results.
          </p>
        </footer>
      </div>
    </main>
  )
}

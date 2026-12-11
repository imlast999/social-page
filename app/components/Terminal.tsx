'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface HistoryItem {
  id: string
  type: 'input' | 'output' | 'error' | 'matrix'
  command?: string
  content?: React.ReactNode
}

interface TerminalProps {
  onExploreProjects?: () => void
}

const OPEN_TARGETS: Record<string, { label: string; url: string }> = {
  instagram: { label: 'Instagram (@imlast999)', url: 'https://instagram.com/imlast999' },
  ig: { label: 'Instagram (@imlast999)', url: 'https://instagram.com/imlast999' },
  'ig dump': { label: 'IG Dump (@councilhousedog)', url: 'https://instagram.com/councilhousedog/' },
  dump: { label: 'IG Dump (@councilhousedog)', url: 'https://instagram.com/councilhousedog/' },
  twitter: { label: 'X / Twitter (@imlast999)', url: 'https://x.com/imlast999' },
  x: { label: 'X / Twitter (@imlast999)', url: 'https://x.com/imlast999' },
  tiktok: { label: 'TikTok (@imlast999_)', url: 'https://tiktok.com/@imlast999_' },
  telegram: { label: 'Telegram (@imlast999)', url: 'https://t.me/imlast999' },
  tg: { label: 'Telegram (@imlast999)', url: 'https://t.me/imlast999' },
  'alpha gc': { label: 'alpha gc (Telegram)', url: 'https://t.me/notalphagc' },
  alphagc: { label: 'alpha gc (Telegram)', url: 'https://t.me/notalphagc' },
  gc: { label: 'alpha gc (Telegram)', url: 'https://t.me/notalphagc' },
  twitch: { label: 'Twitch (imlast999)', url: 'https://twitch.tv/imlast999' },
  'stats.fm': { label: 'stats.fm (imlast999)', url: 'https://stats.fm/imlast999' },
  statsfm: { label: 'stats.fm (imlast999)', url: 'https://stats.fm/imlast999' },
  steam: { label: 'Steam (imlast999)', url: 'https://steamcommunity.com/id/imlast999' },
  roblox: { label: 'Roblox (imlast999)', url: 'https://roblox.com/users/1193901121/profile' },
  github: { label: 'GitHub (@imlast999)', url: 'https://github.com/imlast999' },
  gh: { label: 'GitHub (@imlast999)', url: 'https://github.com/imlast999' },
  fomo: { label: 'FOMO (imlast999)', url: 'https://fomo.family/r/imlast999' },
  axiom: { label: 'Axiom (@imlast999)', url: 'https://axiom.trade/@imlast999' },
  sharks: { label: 'Millionaire Sharks', url: 'https://millionairesharks.com' },
  millionairesharks: { label: 'Millionaire Sharks', url: 'https://millionairesharks.com' },
  cs2: { label: 'CS2 Market Arbitrage (GitHub)', url: 'https://github.com/imlast999/cs-arbitrage' },
  lastedge: { label: 'LastEdge (/lastedge)', url: '/lastedge' },
  web3: { label: 'Web3 Vault (/web3)', url: '/web3' },
}

const AVAILABLE_COMMANDS = [
  'about',
  'setup',
  'skills',
  'projects',
  'lastedge',
  'sharks',
  'cs2',
  'socials',
  'wallets',
  'open',
  'ping',
  'uptime',
  'web3',
  'contact',
  'whoami',
  'uname',
  'pwd',
  'id',
  'date',
  'echo',
  'ls',
  'cat',
  'cd',
  'matrix',
  'history',
  'clear',
  'sudo',
  'help',
]

interface UptimeService {
  name: string
  status: 'RUNNING' | 'STOPPED' | 'DEGRADED' | 'UNKNOWN'
  uptime_seconds: number
}

interface UptimeResponse {
  ok: boolean
  configured?: boolean
  stale?: boolean
  age_seconds?: number
  snapshot?: {
    host: string
    updated_at: string
    services: UptimeService[]
  } | null
  error?: string
}

function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const days = Math.floor(s / 86400)
  const hours = Math.floor((s % 86400) / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  if (days > 0) return `${days}d ${hours}h ${mins}m`
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`
  return `${mins}m ${secs}s`
}

export default function Terminal({ onExploreProjects }: TerminalProps) {
  const router = useRouter()
  const [inputVal, setInputVal] = useState('')
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number>(-1)
  const [isGodMode, setIsGodMode] = useState(false)
  const [history, setHistory] = useState<HistoryItem[]>([
    {
      id: 'welcome-1',
      type: 'output',
      content: (
        <div className="text-zinc-400 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
          Last login: {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} on ttys001{'\n'}
          zsh 5.9 (x86_64-void-space) — Type 'help' for available commands.
        </div>
      ),
    },
  ])
  const [isMatrixRunning, setIsMatrixRunning] = useState(false)
  const contentBodyRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Scroll ONLY inner terminal viewport on output
  useEffect(() => {
    if (contentBodyRef.current) {
      contentBodyRef.current.scrollTop = contentBodyRef.current.scrollHeight
    }
  }, [history, isMatrixRunning])

  const executeCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim()

    // 1. Real Terminal Behavior: Pressing Enter with no text outputs an empty prompt line
    if (!trimmed) {
      setHistory((prev) => [
        ...prev,
        {
          id: `in-${Date.now()}-${Math.random()}`,
          type: 'input',
          command: '',
        },
      ])
      setInputVal('')
      setHistoryIndex(-1)
      return
    }

    // Save to command memory for ArrowUp / ArrowDown navigation
    setCommandHistory((prev) => [...prev, rawCmd])
    setHistoryIndex(-1)

    const lowerCmd = trimmed.toLowerCase()

    const newHistory: HistoryItem[] = [
      ...history,
      {
        id: `in-${Date.now()}-${Math.random()}`,
        type: 'input',
        command: rawCmd,
      },
    ]

    switch (lowerCmd) {
      case 'help':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              zsh: available commands:{'\n'}
              {'  '}about       developer profile and bio{'\n'}
              {'  '}setup       hardware specs and workstation rig{'\n'}
              {'  '}skills      technical competencies and stack{'\n'}
              {'  '}projects    featured applications and repos{'\n'}
              {'  '}lastedge    LastEdge CLI (--help, --status, --pillars, --research, --brokers){'\n'}
              {'  '}sharks      Millionaire Sharks overview{'\n'}
              {'  '}cs2         CS2 Market Arbitrage overview{'\n'}
              {'  '}socials     connected network endpoints{'\n'}
              {'  '}wallets     show &amp; copy EVM / Solana addresses (copy evm | copy sol){'\n'}
              {'  '}open &lt;key&gt;  open any social or project in a new tab{'\n'}
              {'  '}ping        check endpoints &amp; LastEdge VPS readiness{'\n'}
              {'  '}uptime      show session &amp; LastEdge incubation uptime{'\n'}
              {'  '}web3        open decentralized on-chain hub{'\n'}
              {'  '}contact     direct communication channels{'\n'}
              {'  '}whoami      print current user identity{'\n'}
              {'  '}uname       print system kernel and architecture{'\n'}
              {'  '}pwd / id    print working directory or user id{'\n'}
              {'  '}date        print current UTC &amp; local timestamp{'\n'}
              {'  '}echo &lt;msg&gt;  print text to stdout{'\n'}
              {'  '}ls / cat    list or read virtual files{'\n'}
              {'  '}cd &lt;dir&gt;    navigate to projects/, web3/, or lastedge/{'\n'}
              {'  '}matrix      digital stream simulation{'\n'}
              {'  '}history     view command history{'\n'}
              {'  '}clear       wipe terminal screen{'\n'}
              {'  '}sudo        execute with root privileges
            </div>
          ),
        })
        break

      case 'lastedge':
      case 'lastedge --open':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              [lastedge] opening architecture &amp; validation overview... redirecting to /lastedge
            </div>
          ),
        })
        setTimeout(() => {
          router.push('/lastedge')
        }, 250)
        break

      case 'lastedge --help':
      case 'lastedge -h':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-emerald-400 font-semibold">lastedge</span> — Research. Validate. Execute.{'\n\n'}
              usage: lastedge [flag]{'\n'}
              {'  '}--status     dated status snapshot (11 December 2026){'\n'}
              {'  '}--pillars    Six Pillars 2.1.0 validation suite overview{'\n'}
              {'  '}--research   December 2026 portfolio research (H-058/H-059/H-066){'\n'}
              {'  '}--brokers    platform &amp; BROKER_BACKEND configuration{'\n'}
              {'  '}--open       open dedicated /lastedge page{'\n'}
              {'  '}--help       show this help message
            </div>
          ),
        })
        break

      case 'lastedge --status':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-emerald-400">[lastedge --status]</span> snapshot as of 11 December 2026{'\n'}
              demo incubation:      H-023 (BTC) + H-026 (gold) since 2026-11-18 (Just2Trade demo){'\n'}
              validated strategies: 0 (still none validated){'\n'}
              real-money trading:   none anywhere{'\n'}
              60-day challenge:     paused until at least 1 strategy per pair passes validation{'\n'}
              mobile app:           com.lastedge.app v1.1.297 (Google Play){'\n'}
              linux stack:          Debian 13 headless · Wine 11 + RPyC bridge (demo)
            </div>
          ),
        })
        break

      case 'lastedge --pillars':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-emerald-400">[Six Pillars 2.1.0]</span> 6 pillars + hashed verdict · 0/75 planted-edge false positives{'\n'}
              {'  '}P1  Edge-Origin / Monte Carlo ruin &amp; prop breach{'\n'}
              {'  '}P2  Walk-Forward (out-of-sample WFE){'\n'}
              {'  '}P3  Overfitting (Deflated Sharpe Ratio + PBO, trial ledger){'\n'}
              {'  '}P4  Payoff &amp; Friction (spread, commission, slippage){'\n'}
              {'  '}P5  Regimes (regime &amp; out-of-period stress testing){'\n'}
              {'  '}P6  Edge Origin &amp; Robustness (500 random entries, exit plateau, MFE capture){'\n'}
              headline result: none validated (hold-out locked after 2026-05-13 17:00 UTC)
            </div>
          ),
        })
        break

      case 'lastedge --research':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-emerald-400">[December 2026 research]</span> 2020-2026 · fxlivecapital 1.0x{'\n'}
              {'  '}3-asset portfolio (H-058 + H-059 + H-066): PF 1.76 | max closed DD 6.26% | MC prop breach 0.32%{'\n'}
              {'  '}H-066 (EURUSD D1): MARGINAL | score 110 | 5/6 PASS (P1+P3+P4+P5+P6) | PF 1.47 | DSR p = 0.036{'\n'}
              {'  '}H-059 (BTCEUR H4): MARGINAL | score 90 | 0 FAIL | PF 1.61{'\n'}
              {'  '}H-058 + H-059:     corr 0.08 | PF 1.62-1.74 | MC prop breach &lt;1%{'\n'}
              status: Still none validated.
            </div>
          ),
        })
        break

      case 'lastedge --brokers':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-emerald-400">[core/broker]</span> BROKER_BACKEND = mt5 | ctrader | sim{'\n'}
              {'  '}multi-account: engine/run_multi.py (ACCOUNTS=ACC1,ACC3 · ACC1..ACC4 .env format){'\n'}
              {'  '}windows:       native MetaTrader5 Python API + cTrader Open API{'\n'}
              {'  '}linux:         MT5 under Wine 11 + RPyC bridge + cTrader Open API{'\n'}
              {'  '}ctrader state: connector complete &amp; tested offline; app registration &amp; demo pending
            </div>
          ),
        })
        break

      case 'sharks':
      case 'millionairesharks':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-red-400 font-semibold">[Millionaire Sharks]</span> Co-Founder &amp; Lead Engineer{'\n'}
              {'  '}portal:  https://millionairesharks.com (EVM Whitelist, 10-character Lore, Bankscape 2D game){'\n'}
              {'  '}bot:     https://github.com/imlast999/telegram-community-bot (TypeScript, grammY, Prisma){'\n'}
              {'  '}tip:     run &apos;open sharks&apos; to launch in a new tab
            </div>
          ),
        })
        break

      case 'cs2':
      case 'cs-arbitrage':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-amber-400 font-semibold">[CS2 Market Arbitrage]</span> Cross-Market Spread Monitor{'\n'}
              {'  '}stack:   Python, algorithmic spread &amp; liquidity tracking across CS2 skin markets{'\n'}
              {'  '}repo:    https://github.com/imlast999/cs-arbitrage{'\n'}
              {'  '}tip:     run &apos;open cs2&apos; to open the repo in a new tab
            </div>
          ),
        })
        break

      case 'wallets':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              evm wallet: 0x2232047f31888e6EAdC21d920E8FC4BD3ccDE13f{'\n'}
              solana:     Cf9T6dy3job16JEvGF1pw8qe3u9BGsMkDuXEc7XCwhCE{'\n'}
              <span className="text-zinc-400">tip: run &apos;copy evm&apos; or &apos;copy sol&apos; to copy to clipboard</span>
            </div>
          ),
        })
        break

      case 'copy evm': {
        const outId = `out-${Date.now()}-${Math.random()}`
        const addr = '0x2232047f31888e6EAdC21d920E8FC4BD3ccDE13f'
        newHistory.push({
          id: outId,
          type: 'output',
          content: (
            <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              copying EVM wallet...
            </div>
          ),
        })
        if (navigator.clipboard?.writeText) {
          navigator.clipboard
            .writeText(addr)
            .then(() => {
              setHistory((prev) =>
                prev.map((item) =>
                  item.id === outId
                    ? {
                        ...item,
                        content: (
                          <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                            copied EVM wallet: {addr}
                          </div>
                        ),
                      }
                    : item
                )
              )
            })
            .catch(() => {
              setHistory((prev) =>
                prev.map((item) =>
                  item.id === outId
                    ? {
                        ...item,
                        type: 'error',
                        content: (
                          <div className="text-amber-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                            clipboard blocked — copy manually: {addr}
                          </div>
                        ),
                      }
                    : item
                )
              )
            })
        }
        break
      }

      case 'copy sol':
      case 'copy solana': {
        const outId = `out-${Date.now()}-${Math.random()}`
        const addr = 'Cf9T6dy3job16JEvGF1pw8qe3u9BGsMkDuXEc7XCwhCE'
        newHistory.push({
          id: outId,
          type: 'output',
          content: (
            <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              copying Solana wallet...
            </div>
          ),
        })
        if (navigator.clipboard?.writeText) {
          navigator.clipboard
            .writeText(addr)
            .then(() => {
              setHistory((prev) =>
                prev.map((item) =>
                  item.id === outId
                    ? {
                        ...item,
                        content: (
                          <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                            copied Solana wallet: {addr}
                          </div>
                        ),
                      }
                    : item
                )
              )
            })
            .catch(() => {
              setHistory((prev) =>
                prev.map((item) =>
                  item.id === outId
                    ? {
                        ...item,
                        type: 'error',
                        content: (
                          <div className="text-amber-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                            clipboard blocked — copy manually: {addr}
                          </div>
                        ),
                      }
                    : item
                )
              )
            })
        }
        break
      }

      case 'pwd':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              /home/imlast999
            </div>
          ),
        })
        break

      case 'id':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              uid=1000(imlast999) gid=1000(builders) groups=1000(builders),27(sudo)
            </div>
          ),
        })
        break

      case 'date':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              {new Date().toUTCString()}
            </div>
          ),
        })
        break

      case 'uptime':
      case 'ping':
      case 'ping lastedge': {
        const incStart = new Date('2026-11-18T00:00:00Z').getTime()
        const days = Math.max(0, Math.floor((Date.now() - incStart) / 86400000))
        const outId = `out-${Date.now()}-${Math.random()}`
        newHistory.push({
          id: outId,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              <span className="text-emerald-400">[ping / uptime]</span>{'\n'}
              {'  '}imlast999.is-a.dev     HTTP 200 · static edge{'\n'}
              {'  '}lastedge (VPS)       Debian 13 + Wine 11 demo · incubation day {days} (since 2026-11-18){'\n'}
              {'  '}                     <span className="text-zinc-500">querying live LastEdge VPS telemetry...</span>
            </div>
          ),
        })

        void (async () => {
          try {
            const res = await fetch('/api/lastedge-uptime', { cache: 'no-store' })
            const data = (await res.json()) as UptimeResponse
            const snap = data.snapshot
            const updatedNode = (
              <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                <span className="text-emerald-400">[ping / uptime]</span>{'\n'}
                {'  '}imlast999.is-a.dev     HTTP 200 · static edge{'\n'}
                {'  '}lastedge (VPS)       Debian 13 + Wine 11 demo · incubation day {days} (since 2026-11-18){'\n'}
                {snap && snap.services.length > 0 ? (
                  <>
                    {'\n'}
                    {'  '}
                    <span className="text-cyan-400">services ({snap.host})</span>
                    {' · '}
                    <span className={data.stale ? 'text-amber-400' : 'text-zinc-400'}>
                      heartbeat {formatDuration(data.age_seconds ?? 0)} ago{data.stale ? ' (STALE)' : ''}
                    </span>
                    {'\n'}
                    {snap.services.map((svc) => {
                      const color =
                        svc.status === 'RUNNING'
                          ? 'text-emerald-400'
                          : svc.status === 'DEGRADED'
                            ? 'text-amber-400'
                            : 'text-red-400'
                      return (
                        <React.Fragment key={svc.name}>
                          {'    '}
                          {svc.name.padEnd(18, ' ')}
                          <span className={color}>{svc.status.padEnd(9, ' ')}</span>
                          {'  up '}
                          {formatDuration(svc.uptime_seconds)}
                          {'\n'}
                        </React.Fragment>
                      )
                    })}
                  </>
                ) : (
                  <>
                    {'  '}                     <span className="text-zinc-500">
                      {data.ok ? 'awaiting first VPS telemetry push (/api/lastedge-uptime)' : `telemetry error: ${data.error || 'unavailable'}`}
                    </span>
                  </>
                )}
              </div>
            )
            setHistory((prev) => prev.map((item) => (item.id === outId ? { ...item, content: updatedNode } : item)))
          } catch {
            const errNode = (
              <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                <span className="text-emerald-400">[ping / uptime]</span>{'\n'}
                {'  '}imlast999.is-a.dev     HTTP 200 · static edge{'\n'}
                {'  '}lastedge (VPS)       Debian 13 + Wine 11 demo · incubation day {days} (since 2026-11-18){'\n'}
                {'  '}                     <span className="text-amber-400">telemetry endpoint unreachable</span>
              </div>
            )
            setHistory((prev) => prev.map((item) => (item.id === outId ? { ...item, content: errNode } : item)))
          }
        })()
        break
      }

      case 'open':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              usage: open &lt;target&gt; (opens in a new tab){'\n'}
              targets: instagram, ig dump, x, tiktok, telegram, alpha gc, twitch, stats.fm, steam, roblox, github, fomo, axiom, sharks, cs2, lastedge, web3
            </div>
          ),
        })
        break
      case 'web3':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              [web3] accessing on-chain portal... redirecting to /web3
            </div>
          ),
        })
        setTimeout(() => {
          router.push('/web3')
        }, 250)
        break

      case 'about':
      case 'whoami':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              user:     imlast999{'\n'}
              role:     builder / creative developer / crypto explorer{'\n'}
              domain:   imlast999.is-a.dev{'\n'}
              focus:    quantitative systems (LastEdge), Web3 portals, mobile UI{'\n'}
              bio:      crafting high-performance systems and algorithmic software.
            </div>
          ),
        })
        break

      case 'setup':
      case 'neofetch':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              OS:       Windows 11 Pro [Version 10.0.22631]{'\n'}
              Host:     imlast999-station{'\n'}
              Kernel:   x86_64-void{'\n'}
              CPU:      12th Gen Intel(R) Core(TM) i5-12400F (12) @ 4.40GHz{'\n'}
              GPU:      NVIDIA GeForce RTX 4060 Ti 8GB{'\n'}
              Memory:   32768MB (32 GB DDR4){'\n'}
              Disk:     WD Blue SN580 1TB NVMe SSD (PCIe 4.0){'\n'}
              Shell:    zsh 5.9
            </div>
          ),
        })
        break

      case 'skills':
      case 'stack':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              LANGUAGES:    TypeScript, JavaScript, Python, Solidity, Kotlin, C{'\n'}
              FRAMEWORKS:   Next.js 15, React 19, TailwindCSS v4, GSAP, WebGL{'\n'}
              QUANT & ALGO: MetaTrader 5, Strategy Backtesting, Monte Carlo Simulation{'\n'}
              SYSTEMS:      Linux CLI, Git, Vercel CI/CD, Docker, Android SDK
            </div>
          ),
        })
        break

      case 'projects':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              [1] LastEdge           Quantitative Trading Ecosystem for MetaTrader 5{'\n'}
              [2] Millionaire Sharks Syndicate Web3 Hub & Community Bot (millionairesharks.com){'\n'}
              [3] CS2 Arbitrage      Cross-Market Algorithmic Arbitrage & Spread Monitor{'\n\n'}
              navigating to project showcase section...
            </div>
          ),
        })
        if (onExploreProjects) {
          setTimeout(() => onExploreProjects(), 200)
        }
        break

      case 'socials':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              instagram  https://instagram.com/imlast999{'\n'}
              ig dump    https://instagram.com/councilhousedog/{'\n'}
              twitter/x  https://x.com/imlast999{'\n'}
              tiktok     https://tiktok.com/@imlast999_{'\n'}
              telegram   https://t.me/imlast999{'\n'}
              twitch     https://twitch.tv/imlast999{'\n'}
              stats.fm   https://stats.fm/imlast999{'\n'}
              steam      https://steamcommunity.com/id/imlast999{'\n'}
              roblox     https://roblox.com/users/1193901121/profile{'\n'}
              github     https://github.com/imlast999{'\n'}
              evm wallet 0x2232047f31888e6EAdC21d920E8FC4BD3ccDE13f{'\n'}
              solana     Cf9T6dy3job16JEvGF1pw8qe3u9BGsMkDuXEc7XCwhCE{'\n'}
              alpha gc   https://t.me/notalphagc{'\n'}
              fomo       https://fomo.family/r/imlast999{'\n'}
              axiom      https://axiom.trade/@imlast999
            </div>
          ),
        })
        break

      case 'contact':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              email:    lxstbrexthe@gmail.com{'\n'}
              telegram: @imlast999 (https://t.me/imlast999){'\n'}
              twitter/x:  @imlast999 (https://x.com/imlast999)
            </div>
          ),
        })
        break

      case 'history':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              {commandHistory.length === 0
                ? 'No commands in session history.'
                : commandHistory.map((c, i) => `  ${i + 1}  ${c}`).join('\n')}
            </div>
          ),
        })
        break

      case 'sudo root':
        setIsGodMode(true)
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              [ROOT ACCESS AUTHORIZED: MASTER OVERRIDE ACTIVE]{'\n'}
              All security safeguards dissolved. God Mode enabled.{'\n'}
              Welcome to the core terminal, Operator.
            </div>
          ),
        })
        break

      case 'sudo':
      case 'sudo su':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'error',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
              [sudo] password for visitor: **********{'\n'}
              <span className="text-red-400">zsh: permission denied: visitor is not in the sudoers configuration.</span>
            </div>
          ),
        })
        break

      case 'uname':
      case 'uname -a':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              Linux imlast999-station 6.8.0-void-space x86_64 GNU/Linux
            </div>
          ),
        })
        break

      case 'ls':
      case 'ls -la':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              about.txt   contact.md   projects/   setup.log   skills.json   web3/
            </div>
          ),
        })
        break

      case 'cat about.txt':
        executeCommand('about')
        return

      case 'cat setup.log':
        executeCommand('setup')
        return

      case 'cat contact.md':
        executeCommand('contact')
        return

      case 'cat skills.json':
        executeCommand('skills')
        return

      case 'cd':
      case 'cd ~':
      case 'cd /':
      case 'cd ..':
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'output',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              /home/imlast999
            </div>
          ),
        })
        break

      case 'cd projects':
      case 'cd projects/':
        executeCommand('projects')
        return

      case 'cd web3':
      case 'cd web3/':
        executeCommand('web3')
        return

      case 'cd lastedge':
      case 'cd lastedge/':
        executeCommand('lastedge')
        return

      case 'cat projects/':
      case 'cat projects':
        executeCommand('projects')
        return

      case 'matrix':
        setIsMatrixRunning(true)
        newHistory.push({
          id: `out-${Date.now()}`,
          type: 'matrix',
          content: (
            <div className="text-emerald-400 font-mono text-xs whitespace-pre-wrap leading-tight select-none">
              [matrix] initializing stream sequence...{'\n'}
              01001001 01001100 01000001 01010011 01010100 00111001 00111001 00111001{'\n'}
              01110110 01101111 01101001 01100100 00101101 01110011 01110000 01100001 01100011{'\n'}
              wake up, Neo... the Matrix has you.{'\n'}
              [matrix] stream complete.
            </div>
          ),
        })
        setTimeout(() => {
          setIsMatrixRunning(false)
        }, 2000)
        break

      case 'clear':
        setHistory([])
        setInputVal('')
        return

      default: {
        if (lowerCmd.startsWith('open ')) {
          const targetKey = lowerCmd.slice(5).trim()
          const entry = OPEN_TARGETS[targetKey]
          if (entry) {
            window.open(entry.url, '_blank', 'noopener,noreferrer')
            newHistory.push({
              id: `out-${Date.now()}`,
              type: 'output',
              content: (
                <div className="text-emerald-400 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                  [open] launching {entry.label} in a new tab...
                </div>
              ),
            })
          } else {
            newHistory.push({
              id: `err-${Date.now()}`,
              type: 'error',
              content: (
                <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                  open: unknown target &apos;{targetKey}&apos;. Run &apos;open&apos; to see available targets.
                </div>
              ),
            })
          }
          break
        }

        if (lowerCmd.startsWith('echo ')) {
          const msg = trimmed.slice(5)
          newHistory.push({
            id: `out-${Date.now()}`,
            type: 'output',
            content: (
              <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                {msg}
              </div>
            ),
          })
          break
        }

        if (lowerCmd.startsWith('cd ')) {
          const dir = trimmed.slice(3).trim()
          newHistory.push({
            id: `err-${Date.now()}`,
            type: 'error',
            content: (
              <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                zsh: cd: no such file or directory: {dir}
              </div>
            ),
          })
          break
        }

        if (lowerCmd.startsWith('cat ')) {
          const file = trimmed.slice(4).trim()
          newHistory.push({
            id: `err-${Date.now()}`,
            type: 'error',
            content: (
              <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                cat: {file}: No such file or directory
              </div>
            ),
          })
          break
        }

        if (lowerCmd.startsWith('ping ')) {
          const host = trimmed.slice(5).trim()
          newHistory.push({
            id: `out-${Date.now()}`,
            type: 'output',
            content: (
              <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                ping {host}: only &apos;ping&apos; (LastEdge VPS) and &apos;imlast999.is-a.dev&apos; are monitored. Run &apos;ping&apos; or &apos;uptime&apos;.
              </div>
            ),
          })
          break
        }

        newHistory.push({
          id: `err-${Date.now()}`,
          type: 'error',
          content: (
            <div className="text-zinc-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
              zsh: command not found: {rawCmd}
            </div>
          ),
        })
        break
      }
    }

    setHistory(newHistory)
    setInputVal('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    executeCommand(inputVal)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Ctrl + L or Cmd + K to clear terminal screen
    if ((e.ctrlKey && e.key.toLowerCase() === 'l') || (e.metaKey && e.key.toLowerCase() === 'k')) {
      e.preventDefault()
      setHistory([])
      setInputVal('')
      return
    }

    // Arrow Up (navigate backward through command history)
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (commandHistory.length === 0) return
      const nextIdx = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1)
      setHistoryIndex(nextIdx)
      setInputVal(commandHistory[nextIdx] || '')
      return
    }

    // Arrow Down (navigate forward through command history)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex === -1) return
      const nextIdx = historyIndex + 1
      if (nextIdx >= commandHistory.length) {
        setHistoryIndex(-1)
        setInputVal('')
      } else {
        setHistoryIndex(nextIdx)
        setInputVal(commandHistory[nextIdx])
      }
      return
    }

    // Tab (command auto-completion)
    if (e.key === 'Tab') {
      e.preventDefault()
      const prefix = inputVal.trim().toLowerCase()
      if (!prefix) return
      const matches = AVAILABLE_COMMANDS.filter((c) => c.startsWith(prefix))
      if (matches.length === 1) {
        setInputVal(matches[0])
      } else if (matches.length > 1) {
        setHistory((prev) => [
          ...prev,
          {
            id: `in-${Date.now()}`,
            type: 'input',
            command: inputVal,
          },
          {
            id: `out-${Date.now()}`,
            type: 'output',
            content: (
              <div className="text-zinc-400 font-mono text-xs whitespace-pre-wrap">
                {matches.join('   ')}
              </div>
            ),
          },
        ])
      }
      return
    }
  }

  const promptPrefix = isGodMode ? 'imlast999@is-a.dev [ROOT] #' : 'imlast999@is-a.dev ~ %'

  return (
    <div className="w-full max-w-4xl mx-auto px-4">
      {/* Terminal Window with Subtle Cyber Neon Glow */}
      <div className={`relative rounded-xl bg-[#08080c]/95 border ${
        isGodMode ? 'border-emerald-400/80 shadow-[0_0_60px_rgba(16,185,129,0.25)]' : 'border-zinc-700/80 shadow-[0_0_40px_rgba(16,185,129,0.08),0_0_2px_rgba(16,185,129,0.3),0_20px_60px_rgba(0,0,0,0.9)]'
      } backdrop-blur-2xl overflow-hidden ring-1 ring-white/5 transition-all duration-500`}>
        
        {/* Subtle CRT Scanlines Overlay */}
        <div className="terminal-scanlines pointer-events-none absolute inset-0 z-20 opacity-30 mix-blend-overlay" />

        {/* Ambient Top Light Line */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />

        {/* Terminal Header Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-950/90 border-b border-zinc-800/90 select-none relative z-30">
          {/* macOS Style Traffic Dots */}
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#ff5f56] inline-block shadow-[0_0_8px_rgba(255,95,86,0.3)]" />
            <span className="w-3 h-3 rounded-full bg-[#ffbd2e] inline-block shadow-[0_0_8px_rgba(255,189,46,0.3)]" />
            <span className="w-3 h-3 rounded-full bg-[#27c93f] inline-block shadow-[0_0_8px_rgba(39,201,63,0.3)]" />
          </div>

          {/* Terminal Title */}
          <div className="text-xs font-mono text-zinc-300 flex items-center gap-1.5 font-medium">
            <span className={isGodMode ? 'text-emerald-300 font-bold' : 'text-emerald-400'}>
              imlast999@is-a.dev
            </span>
            <span className="text-zinc-600">:</span>
            <span className="text-cyan-400">{isGodMode ? '/root' : '~'}</span>
            <span className="text-zinc-500">({isGodMode ? 'godmode' : 'zsh'})</span>
          </div>

          {/* Shell Status Tag */}
          <div className="text-right text-[11px] font-mono text-emerald-400/80 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{isGodMode ? 'ROOT OVERRIDE' : 'online'}</span>
          </div>
        </div>

        {/* Terminal Output Body */}
        <div
          ref={contentBodyRef}
          onClick={() => inputRef.current?.focus({ preventScroll: true })}
          className="p-4 sm:p-5 font-mono text-xs sm:text-sm min-h-[280px] max-h-[460px] overflow-y-auto space-y-2 cursor-text bg-[#07070a]/95 relative z-10"
        >
          {history.map((item) => (
            <div key={item.id} className="space-y-0.5">
              {item.type === 'input' && (
                <div className="flex items-center gap-2 text-zinc-300">
                  <span className={`font-bold whitespace-nowrap select-none ${
                    isGodMode ? 'text-amber-400' : 'text-emerald-400'
                  }`}>
                    {promptPrefix}
                  </span>
                  <span className="text-white font-medium">{item.command}</span>
                </div>
              )}
              {item.content && <div className="pl-0">{item.content}</div>}
            </div>
          ))}

          {/* Active Input Line with authentic inline green block cursor */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
            <span className={`font-bold whitespace-nowrap select-none ${
              isGodMode ? 'text-amber-400' : 'text-emerald-400'
            }`}>
              {promptPrefix}
            </span>
            <div 
              className="flex-1 flex items-center relative cursor-text min-h-[20px]"
              onClick={() => inputRef.current?.focus({ preventScroll: true })}
            >
              <span className="text-white whitespace-pre font-mono text-xs sm:text-sm">
                {inputVal}
              </span>
              {/* Authentic thick green block cursor right after the typed text */}
              <span className={`inline-block w-2.5 h-4 ${
                isGodMode ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
              } animate-terminal-cursor select-none shrink-0`} />
              <input
                ref={inputRef}
                type="text"
                aria-label="Terminal command input"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={handleKeyDown}
                className="absolute inset-0 w-full h-full opacity-0 cursor-text pointer-events-auto"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck="false"
              />
            </div>
          </form>

          {/* Clickable quick commands for non-CLI visitors */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-800/70">
            <span className="text-[11px] text-zinc-400 mr-1 select-none">quick:</span>
            {['about', 'projects', 'uptime', 'wallets', 'help'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  executeCommand(cmd)
                  inputRef.current?.focus({ preventScroll: true })
                }}
                className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 hover:border-emerald-500/50 text-[11px] font-mono text-zinc-300 hover:text-emerald-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

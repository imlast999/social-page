'use client'

import TiltStackScroll, { TiltStackCard } from './TiltStackScroll'

const PROJECT_CARDS: TiltStackCard[] = [
  {
    title: 'LastEdge',
    kicker: 'Quantitative Systems / Algo Trading',
    description:
      'Institutional-grade quantitative trading ecosystem split into three micro-architectures: Trading Engine (sub-second MT5 routing, Risk Engine v2 & 110 CI tests), Strategy Lab (WFA & 1,000+ Monte Carlo stress permutations), and LastEdge App (React Native / Expo + FastAPI telemetry) running 24/7 via PM2.',
    image: '/images/cf6d6e13-82b4-432e-b276-36620e8c4036.png',
    imageMode: 'contain',
    alt: 'LastEdge official banner — Research. Validate. Execute.',
    tags: ['Python 3.12', 'TypeScript', 'React Native', 'FastAPI', 'MetaTrader 5'],
    price: 'MT5',
    priceNote: '24/7 AUTONOMOUS',
    secondaryCta: 'GitHub',
    secondaryHref: 'https://github.com/imlast999/LastEdge',
    cta: 'Explore LastEdge',
    href: '/lastedge',
    accent: '#10b981',
  },
  {
    title: 'Millionaire Sharks',
    kicker: 'Co-Founder & Lead Engineer · Syndicate & Bot',
    description:
      'Luxury Web3 syndicate ecosystem combining an EVM Whitelist Engine, 10-character Lore Universe, 60 FPS Canvas arcade ("Bankscape") with Neon Postgres leaderboard, plus an open-sourced Telegram Community & Crypto BuyBot fork built with TypeScript, grammY, Prisma, and DexScreener API for any community.',
    image: '/images/millionaire_sharks_banner.png',
    imageMode: 'logo',
    alt: 'Millionaire Sharks official transparent banner',
    tags: ['React 19', 'TypeScript', 'grammY', 'Prisma', 'Neon Postgres', 'DexScreener API'],
    price: 'LIVE',
    priceNote: 'PORTAL & BOT',
    secondaryCta: 'Bot repo',
    secondaryHref: 'https://github.com/imlast999/telegram-community-bot',
    cta: 'Launch portal',
    href: 'https://millionairesharks.com',
    accent: '#dc2626',
  },
  {
    title: 'CS2 Market Arbitrage',
    kicker: 'Algorithmic Arbitrage / Market Microstructure',
    description:
      'Cross-market algorithmic arbitrage and real-time liquidity spread monitoring system. Continuously scans pricing discrepancies and orderbook spreads across Counter-Strike 2 skin marketplaces to surface deterministic arbitrage opportunities.',
    image: '/images/Gemini_Generated_Image_kga0skkga0skkga0.jpeg',
    alt: 'CS2 Market Arbitrage — Counter-Strike 2',
    tags: ['Python', 'Arbitrage', 'Liquidity Spreads', 'Market Data', 'Algorithms'],
    price: 'CS2',
    priceNote: 'OPEN SOURCE',
    cta: 'View repo',
    href: 'https://github.com/imlast999/cs-arbitrage',
    accent: '#f59e0b',
  },
]

export default function ProjectsShowcase() {
  return (
    <section id="projects-section" className="w-full select-none">
      <TiltStackScroll
        cards={PROJECT_CARDS}
        eyebrow="Selected Works"
        heading="Actual Projects"
        height="100svh"
        snap={false}
      />
    </section>
  )
}

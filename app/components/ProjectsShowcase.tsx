'use client'

import TiltStackScroll, { TiltStackCard } from './TiltStackScroll'

const PROJECT_CARDS: TiltStackCard[] = [
  {
    title: 'LastEdge',
    kicker: 'Quantitative Systems / Algo Trading',
    description:
      'Research-first quantitative trading platform for MetaTrader 5. Build, validate, and deploy systematic trading strategies using backtesting, walk-forward analysis, Monte Carlo simulation, exit research, live execution, and real-time monitoring.',
    image: '/images/project_lastedge.jpg',
    alt: 'LastEdge quantitative trading equity curves and Monte Carlo telemetry',
    tags: ['Python', 'TypeScript', 'MetaTrader 5', 'Backtesting', 'Strategy Lab'],
    price: 'MT5',
    priceNote: 'ACTIVE REPOSITORY',
    cta: 'View repo',
    href: 'https://github.com/imlast999/LastEdge',
    accent: '#10b981',
  },
  {
    title: 'Millionaire Sharks',
    kicker: 'Co-Founder & Lead Engineer · Syndicate Hub',
    description:
      'Official luxury Web3 syndicate ecosystem featuring a step-by-step EVM Whitelist Engine, an interactive 10-character multimedia Lore Universe, an in-house 60 FPS HTML5 Canvas arcade game ("Bankscape"), and an anti-sybil IP-locked global leaderboard backed by Neon Serverless Postgres.',
    image: '/images/project_sharks.jpg',
    alt: 'Millionaire Sharks luxury obsidian and gold vault atmosphere',
    tags: ['React 19', 'Canvas 2D Engine', 'Web Audio API', 'Neon Postgres', 'Vercel Serverless'],
    price: 'LIVE',
    priceNote: 'PORTAL & GAME',
    cta: 'Launch portal',
    href: 'https://millionairesharks.com',
    accent: '#F0C75E',
  },
  {
    title: 'SpotifyUI',
    kicker: 'Android / UI Engineering',
    description:
      'Custom Android application that revamps your mobile UI into a dedicated, distraction-free minimalist MP3 player with a sleek, music-centric aesthetic and offline local audio indexing.',
    image: '/images/project_spotifyui.jpg',
    alt: 'SpotifyUI minimalist dark audio visualizer background',
    tags: ['Android', 'Kotlin', 'Audio Player', 'UI/UX Design', 'Minimalist'],
    price: 'WIP',
    priceNote: 'IN CRAFTING',
    accent: '#a855f7',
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
        snap={true}
      />
    </section>
  )
}

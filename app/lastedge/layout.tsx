import type { Metadata } from 'next'

export const metadata: Metadata = {
  metadataBase: new URL('https://imlast999.is-a.dev'),
  title: 'LastEdge — Research. Validate. Execute. | imlast999',
  description:
    'LastEdge is a research-first quantitative trading ecosystem for MetaTrader 5, with Six Pillars 2.1.0 validation and demo-only incubation.',
  openGraph: {
    title: 'LastEdge — Research. Validate. Execute. | imlast999',
    description:
      'LastEdge is a research-first quantitative trading ecosystem for MetaTrader 5, with Six Pillars 2.1.0 validation and demo-only incubation.',
    images: [
      {
        url: '/images/cf6d6e13-82b4-432e-b276-36620e8c4036.png',
        width: 1200,
        height: 492,
        alt: 'LastEdge — Research. Validate. Execute.',
      },
    ],
  },
}

export default function LastEdgeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}

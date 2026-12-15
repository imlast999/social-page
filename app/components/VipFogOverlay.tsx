'use client'

import React, { useEffect, useRef, useState } from 'react'

export function VipFogOverlay() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = useState(true)

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 z-10 overflow-hidden select-none ${
        inView ? '' : 'vip-fog-paused'
      }`}
    >
      {/* Hidden SVG fractal noise filter for organic cloud wisps */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="vip-fog-noise-a" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.022"
              numOctaves="4"
              seed="7"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.72
                      0 0 0 0 0.78
                      0 0 0 0 0.76
                      0 0 0 0.52 -0.14"
            />
          </filter>
          <filter id="vip-fog-noise-b" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.008 0.015"
              numOctaves="3"
              seed="21"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.06
                      0 0 0 0 0.72
                      0 0 0 0 0.50
                      0 0 0 0.30 -0.10"
            />
          </filter>
        </defs>
      </svg>

      {/* Base atmospheric veil */}
      <div className="absolute inset-0 bg-[#08080c]/55 backdrop-blur-[3px]" />

      {/* Layer 1: Seamless drifting mist bank (left) */}
      <div
        className="vip-fog-layer-a absolute inset-y-0 left-0 w-[200%] flex pointer-events-none opacity-80"
        aria-hidden="true"
      >
        <div
          className="w-1/2 h-full"
          style={{
            background:
              'radial-gradient(ellipse 48% 58% at 22% 45%, rgba(212,220,224,0.22), transparent 72%), radial-gradient(ellipse 44% 52% at 72% 58%, rgba(161,172,178,0.18), transparent 70%)',
            filter: 'url(#vip-fog-noise-a)',
          }}
        />
        <div
          className="w-1/2 h-full"
          style={{
            background:
              'radial-gradient(ellipse 48% 58% at 22% 45%, rgba(212,220,224,0.22), transparent 72%), radial-gradient(ellipse 44% 52% at 72% 58%, rgba(161,172,178,0.18), transparent 70%)',
            filter: 'url(#vip-fog-noise-a)',
          }}
        />
      </div>

      {/* Layer 2: Counter-drifting deeper emerald-tinted mist (right) */}
      <div
        className="vip-fog-layer-b absolute inset-y-0 left-0 w-[200%] flex pointer-events-none opacity-75"
        aria-hidden="true"
      >
        <div
          className="w-1/2 h-full"
          style={{
            background:
              'radial-gradient(ellipse 52% 60% at 35% 60%, rgba(16,185,129,0.16), transparent 74%), radial-gradient(ellipse 46% 54% at 80% 35%, rgba(228,228,231,0.15), transparent 72%)',
            filter: 'url(#vip-fog-noise-b)',
          }}
        />
        <div
          className="w-1/2 h-full"
          style={{
            background:
              'radial-gradient(ellipse 52% 60% at 35% 60%, rgba(16,185,129,0.16), transparent 74%), radial-gradient(ellipse 46% 54% at 80% 35%, rgba(228,228,231,0.15), transparent 72%)',
            filter: 'url(#vip-fog-noise-b)',
          }}
        />
      </div>

      {/* Layer 3: Soft volumetric swell for depth */}
      <div
        className="vip-fog-layer-c absolute -inset-6 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 65% 48% at 50% 52%, rgba(244,244,245,0.10), rgba(8,8,12,0.42) 68%, rgba(8,8,12,0.85) 100%)',
        }}
      />

      {/* Edge vignette so fog dissolves cleanly into the card border */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          boxShadow: 'inset 0 0 48px 18px rgba(8, 8, 12, 0.85)',
        }}
      />

      {/* Foreground message floating above the mist */}
      <div className="relative z-20 h-full min-h-[240px] flex flex-col items-center justify-center text-center px-6 py-10">
        <span className="mb-3 px-3 py-1 rounded-full bg-zinc-950/80 border border-zinc-700/80 shadow-lg font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300 backdrop-blur-sm">
          Locked · Validation Pending
        </span>
        <p className="text-base sm:text-lg font-mono font-medium text-white max-w-md drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          The VIP Signals channel is not available yet...
        </p>
        <p className="mt-2 text-xs text-zinc-300/90 max-w-md drop-shadow-[0_1px_8px_rgba(0,0,0,0.95)]">
          Access stays closed until at least one strategy passes Six Pillars v2 validation.
        </p>
      </div>
    </div>
  )
}

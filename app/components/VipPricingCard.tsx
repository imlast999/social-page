'use client'

import React from 'react'

interface VipPricingCardProps {
  enabled: boolean
  loadingPlan: 'monthly' | 'annual' | null
  error: string | null
  onCheckout: (plan: 'monthly' | 'annual') => void
}

function PlusCorner({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      className={className}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
    </svg>
  )
}

function ShieldCheck({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      className={className}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3l7 3v5c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-3z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
    </svg>
  )
}

export function VipPricingCard({
  enabled,
  loadingPlan,
  error,
  onCheckout,
}: VipPricingCardProps) {
  const isBusy = loadingPlan !== null

  return (
    <div className="relative py-2">
      {/* Subtle radial-masked grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_80%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-3xl space-y-3">
        <div className="relative grid md:grid-cols-2 gap-3 bg-zinc-950/95 border border-zinc-800 p-4 rounded-xl">
          <PlusCorner className="absolute -top-2.5 -left-2.5 size-5 text-zinc-500" />
          <PlusCorner className="absolute -top-2.5 -right-2.5 size-5 text-zinc-500" />
          <PlusCorner className="absolute -bottom-2.5 -left-2.5 size-5 text-zinc-500" />
          <PlusCorner className="absolute -right-2.5 -bottom-2.5 size-5 text-zinc-500" />

          {/* Monthly Plan */}
          <div className="w-full rounded-lg border border-zinc-800/70 bg-zinc-900/30 px-5 pt-5 pb-5 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-white leading-none">Monthly</h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-800/90 border border-zinc-700/70 font-mono text-[11px] text-zinc-300">
                  Flexible
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Full real-time VIP channel access, billed month to month.
              </p>
            </div>

            <div className="mt-8 space-y-4">
              <div>
                <div className="flex items-baseline gap-1 text-zinc-400">
                  <span className="text-lg font-mono">€</span>
                  <span className="text-4xl font-extrabold tracking-tight text-white font-mono">
                    19.99
                  </span>
                  <span className="text-sm font-mono">/month</span>
                </div>
                <p className="font-mono text-[11px] text-zinc-500 mt-1">
                  Cancel anytime · Promo codes supported
                </p>
              </div>

              <button
                type="button"
                onClick={() => onCheckout('monthly')}
                disabled={!enabled || isBusy}
                className="w-full px-4 py-2.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white font-mono text-xs font-semibold tracking-wide transition-colors cursor-pointer"
              >
                {loadingPlan === 'monthly' ? 'Redirecting to Stripe...' : 'Start Monthly Plan'}
              </button>
            </div>
          </div>

          {/* Annual Plan (Highlighted with animated border trail) */}
          <div className="relative w-full rounded-lg border border-emerald-500/40 bg-zinc-900/60 px-5 pt-5 pb-5 flex flex-col justify-between overflow-hidden">
            {/* Animated subtle border trail */}
            <div
              className="pointer-events-none absolute inset-0 rounded-lg"
              style={{
                padding: '1px',
                background:
                  'conic-gradient(from var(--vip-angle, 0deg), transparent 72%, rgba(16,185,129,0.75) 88%, rgba(255,255,255,0.85) 95%, transparent 100%)',
                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
                animation: 'vipBorderSpin 5s linear infinite',
              }}
              aria-hidden="true"
            />
            <style>{`
              @property --vip-angle { syntax: '<angle>'; initial-value: 0deg; inherits: false; }
              @keyframes vipBorderSpin { to { --vip-angle: 360deg; } }
            `}</style>

            <div className="relative space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-white leading-none">Annual</h3>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs text-zinc-500 line-through">€239.88</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/40 font-mono text-[11px] font-semibold text-emerald-300">
                    17% off
                  </span>
                </div>
              </div>
              <p className="text-xs text-zinc-400">
                Save €39.88/year with an annual commitment (€16.67/mo effective).
              </p>
            </div>

            <div className="relative mt-8 space-y-4">
              <div>
                <div className="flex items-baseline gap-1 text-zinc-400">
                  <span className="text-lg font-mono">€</span>
                  <span className="text-4xl font-extrabold tracking-tight text-white font-mono">
                    200
                  </span>
                  <span className="text-sm font-mono">/year</span>
                </div>
                <p className="font-mono text-[11px] text-emerald-400/90 mt-1">
                  Best value · Full 12-month protected access
                </p>
              </div>

              <button
                type="button"
                onClick={() => onCheckout('annual')}
                disabled={!enabled || isBusy}
                className="w-full px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-mono text-xs font-semibold tracking-wide transition-colors cursor-pointer"
              >
                {loadingPlan === 'annual' ? 'Redirecting to Stripe...' : 'Get Started Annually'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p className="text-center font-mono text-xs text-red-400">{error}</p>
        )}

        <div className="flex items-center justify-center gap-2 text-xs text-zinc-400 pt-1">
          <ShieldCheck className="size-4 text-emerald-400 shrink-0" />
          <span>
            1-time personal Telegram invite generated automatically after Stripe checkout · No hidden fees
          </span>
        </div>
      </div>
    </div>
  )
}

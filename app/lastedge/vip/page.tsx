'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

function VipInviteContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string>('')

  useEffect(() => {
    if (!sessionId) {
      setStatus('error')
      setErrorMsg('Missing Stripe checkout session ID.')
      return
    }
    let cancelled = false
    const verifyAndFetchLink = async () => {
      try {
        const res = await fetch(
          `/api/stripe/vip-link?session_id=${encodeURIComponent(sessionId)}`,
          { cache: 'no-store' }
        )
        const data = await res.json()
        if (cancelled) return
        if (res.ok && data?.ok && data?.invite_link) {
          setInviteLink(data.invite_link)
          setStatus('ready')
        } else {
          setErrorMsg(data?.error || 'Could not verify payment.')
          setStatus('error')
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Network error verifying your Stripe payment.')
          setStatus('error')
        }
      }
    }
    verifyAndFetchLink()
    return () => {
      cancelled = true
    }
  }, [sessionId])

  return (
    <div className="max-w-lg w-full rounded-2xl bg-zinc-950 border border-zinc-800 p-8 space-y-6 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-400">
        LastEdge · VIP Signals
      </p>

      {status === 'loading' && (
        <div className="space-y-3">
          <h1 className="text-2xl font-semibold text-white">Verifying payment...</h1>
          <p className="text-sm text-zinc-400">
            Confirming your Stripe checkout and generating a single-use Telegram invite link.
          </p>
        </div>
      )}

      {status === 'ready' && inviteLink && (
        <div className="space-y-5">
          <h1 className="text-2xl font-semibold text-white">Access granted</h1>
          <p className="text-sm text-zinc-300 leading-relaxed">
            Your personal invite link below works for <strong>1 user only</strong> and expires in
            24 hours. Do not share it.
          </p>
          <a
            href={inviteLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center w-full px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-mono text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            Join Private Telegram Channel →
          </a>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold text-white">Unavailable</h1>
          <p className="text-sm text-zinc-400">{errorMsg}</p>
        </div>
      )}

      <div className="pt-4 border-t border-zinc-800/80">
        <Link
          href="/lastedge"
          className="font-mono text-xs text-zinc-400 hover:text-white transition-colors"
        >
          ← Back to LastEdge
        </Link>
      </div>
    </div>
  )
}

export default function LastEdgeVipPage() {
  return (
    <main className="min-h-screen w-full bg-[#08080c] text-[#ededed] flex items-center justify-center px-6">
      <Suspense
        fallback={
          <div className="text-sm font-mono text-zinc-400">Loading VIP verification...</div>
        }
      >
        <VipInviteContent />
      </Suspense>
    </main>
  )
}

import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}

export async function POST(req: NextRequest) {
  if (process.env.VIP_SIGNALS_ENABLED !== 'true') {
    return NextResponse.json(
      { ok: false, error: 'The VIP Signals channel is not available yet...' },
      { status: 503 }
    )
  }

  const expectedSecret = (
    process.env.VIP_BOT_SECRET ||
    process.env.LASTEDGE_TELEMETRY_SECRET ||
    ''
  ).trim()
  const providedSecret = (req.headers.get('x-vip-bot-secret') || '').trim()
  if (!expectedSecret || !providedSecret || !safeEqual(providedSecret, expectedSecret)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  let body: { subscription_id?: string; telegram_user_id?: string | number } = {}
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 })
  }

  const subId = String(body.subscription_id || '').trim()
  const tgUserId = String(body.telegram_user_id || '').trim()
  if (!/^sub_[a-zA-Z0-9]+$/.test(subId) || !/^\d+$/.test(tgUserId)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid subscription_id or telegram_user_id' },
      { status: 400 }
    )
  }

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim()
  const botToken = process.env.TELEGRAM_VIP_BOT_TOKEN?.trim()
  const channelId = process.env.TELEGRAM_VIP_CHANNEL_ID?.trim()
  if (!secretKey || !botToken || !channelId) {
    return NextResponse.json(
      { ok: false, error: 'Stripe or Telegram VIP environment variables are missing.' },
      { status: 500 }
    )
  }

  try {
    // 1. Fetch subscription from Stripe
    const subRes = await fetch(
      `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subId)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: 'no-store',
      }
    )
    const sub = await subRes.json()
    if (!subRes.ok) {
      return NextResponse.json(
        { ok: false, error: sub?.error?.message || 'Subscription not found.' },
        { status: 404 }
      )
    }

    if (sub.status !== 'active' && sub.status !== 'trialing') {
      return NextResponse.json(
        { ok: false, error: `Subscription is not active (${sub.status}).` },
        { status: 402 }
      )
    }

    if (sub.metadata?.vip_redeemed === 'true') {
      return NextResponse.json(
        { ok: false, error: 'This subscription invite has already been redeemed.' },
        { status: 409 }
      )
    }

    // 2. Create single-use Telegram invite link (member_limit = 1)
    const expireUnix = Math.floor(Date.now() / 1000) + 60 * 60 * 24
    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createChatInviteLink`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: channelId,
        name: `VIP ${subId.slice(-8)} u${tgUserId}`,
        member_limit: 1,
        expire_date: expireUnix,
      }),
    })
    const tgData = await tgRes.json()
    const inviteLink = tgData?.result?.invite_link
    if (!tgRes.ok || !tgData?.ok || !inviteLink) {
      return NextResponse.json(
        { ok: false, error: tgData?.description || 'Failed to create Telegram invite link.' },
        { status: 502 }
      )
    }

    // 3. Classify plan (monthly vs annual) & bind telegram_user_id to Stripe Subscription and Customer
    const firstItem = Array.isArray(sub?.items?.data) ? sub.items.data[0] : null
    const priceObj = firstItem?.price || {}
    const priceId = String(priceObj.id || '')
    const interval = String(priceObj?.recurring?.interval || 'month').toLowerCase()
    const annualPriceId = (process.env.STRIPE_ANNUAL_PRICE_ID || 'price_1UnJHKD6z58vFZynLURpixAQ').trim()
    const plan = interval === 'year' || (annualPriceId && priceId === annualPriceId) ? 'annual' : 'monthly'
    const periodEnd = sub.current_period_end ?? firstItem?.current_period_end ?? null

    const metaParams = new URLSearchParams({
      'metadata[telegram_user_id]': tgUserId,
      'metadata[vip_redeemed]': 'true',
      'metadata[vip_redeemed_at]': new Date().toISOString(),
      'metadata[vip_plan]': plan,
      'metadata[vip_interval]': interval,
      ...(priceId ? { 'metadata[vip_price_id]': priceId } : {}),
      ...(periodEnd ? { 'metadata[vip_current_period_end]': String(periodEnd) } : {}),
    })
    await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subId)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: metaParams.toString(),
    })

    if (typeof sub.customer === 'string' && sub.customer.startsWith('cus_')) {
      const custParams = new URLSearchParams({
        'metadata[telegram_user_id]': tgUserId,
      })
      await fetch(`https://api.stripe.com/v1/customers/${encodeURIComponent(sub.customer)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: custParams.toString(),
      })
    }

    return NextResponse.json({
      ok: true,
      invite_link: inviteLink,
      plan,
      interval,
      current_period_end: periodEnd,
    })
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Server error verifying VIP subscription.' },
      { status: 500 }
    )
  }
}

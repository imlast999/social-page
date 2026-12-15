import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  if (process.env.VIP_SIGNALS_ENABLED !== 'true') {
    return NextResponse.json(
      { ok: false, error: 'The VIP Signals channel is not available yet...' },
      { status: 503 }
    )
  }

  const sessionId = req.nextUrl.searchParams.get('session_id')?.trim()
  if (!sessionId || !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) {
    return NextResponse.json({ ok: false, error: 'Invalid session_id.' }, { status: 400 })
  }

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim()
  if (!secretKey) {
    return NextResponse.json(
      { ok: false, error: 'Stripe environment variables are missing.' },
      { status: 500 }
    )
  }

  const botUsername = (process.env.TELEGRAM_VIP_BOT_USERNAME || 'LastEdgeBot').replace(/^@/, '')

  try {
    const sessionRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: 'no-store',
      }
    )
    const session = await sessionRes.json()
    if (!sessionRes.ok) {
      return NextResponse.json(
        { ok: false, error: session?.error?.message || 'Stripe session lookup failed.' },
        { status: 404 }
      )
    }

    if (session.payment_status !== 'paid') {
      return NextResponse.json(
        { ok: false, error: 'Payment not completed yet.' },
        { status: 402 }
      )
    }

    const subId = typeof session.subscription === 'string' ? session.subscription : ''
    if (!subId || !/^sub_[a-zA-Z0-9]+$/.test(subId)) {
      return NextResponse.json(
        { ok: false, error: 'Subscription ID not found on this checkout session.' },
        { status: 400 }
      )
    }

    const botUrl = `https://t.me/${botUsername}?start=vip_${subId}`
    return NextResponse.json({ ok: true, bot_url: botUrl, subscription_id: subId })
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Server error verifying Stripe checkout.' },
      { status: 500 }
    )
  }
}

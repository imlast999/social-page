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
  const botToken = process.env.TELEGRAM_VIP_BOT_TOKEN?.trim()
  const channelId = process.env.TELEGRAM_VIP_CHANNEL_ID?.trim()

  if (!secretKey || !botToken || !channelId) {
    return NextResponse.json(
      { ok: false, error: 'Stripe or Telegram VIP environment variables are missing.' },
      { status: 500 }
    )
  }

  try {
    // 1. Verify payment status with Stripe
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

    // 2. Return existing single-use link if already issued for this session (idempotent)
    const existingLink = session.metadata?.telegram_invite_link
    if (typeof existingLink === 'string' && existingLink.startsWith('https://t.me/')) {
      return NextResponse.json({ ok: true, invite_link: existingLink, reused: true })
    }

    // 3. Create a fresh single-use Telegram invite link (member_limit = 1)
    const expireUnix = Math.floor(Date.now() / 1000) + 60 * 60 * 24 // 24h to redeem
    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createChatInviteLink`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: channelId,
        name: `Stripe ${sessionId.slice(-10)}`,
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

    // 4. Persist link in Stripe session metadata so reloads cannot mint extra invites
    const metaParams = new URLSearchParams({
      'metadata[telegram_invite_link]': inviteLink,
      'metadata[telegram_invite_issued_at]': new Date().toISOString(),
    })
    await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: metaParams.toString(),
      }
    )

    return NextResponse.json({ ok: true, invite_link: inviteLink, reused: false })
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Server error issuing VIP invite link.' },
      { status: 500 }
    )
  }
}

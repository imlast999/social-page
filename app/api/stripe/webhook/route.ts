import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

function verifyStripeSignature(payload: string, sigHeader: string, secret: string): boolean {
  const parts = Object.fromEntries(
    sigHeader.split(',').map((item) => {
      const [k, v] = item.split('=', 2)
      return [k?.trim(), v?.trim()]
    })
  )
  const ts = parts.t
  const v1 = parts.v1
  if (!ts || !v1) return false

  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(ts))
  if (!Number.isFinite(ageSec) || ageSec > 300) return false

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${ts}.${payload}`, 'utf8')
    .digest('hex')

  const a = Buffer.from(expected, 'hex')
  const b = Buffer.from(v1, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

async function kickFromVipChannel(botToken: string, channelId: string, tgUserId: string) {
  await fetch(`https://api.telegram.org/bot${botToken}/banChatMember`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: channelId, user_id: Number(tgUserId) }),
  })
  // Unban immediately so the user can re-subscribe in the future
  await fetch(`https://api.telegram.org/bot${botToken}/unbanChatMember`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: channelId,
      user_id: Number(tgUserId),
      only_if_banned: true,
    }),
  })
}

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim()
  const sigHeader = req.headers.get('stripe-signature') || ''
  if (!webhookSecret || !sigHeader) {
    return NextResponse.json({ ok: false, error: 'Missing webhook signature' }, { status: 400 })
  }

  const rawBody = await req.text()
  if (!verifyStripeSignature(rawBody, sigHeader, webhookSecret)) {
    return NextResponse.json({ ok: false, error: 'Invalid Stripe signature' }, { status: 400 })
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } }
  try {
    event = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 })
  }

  const type = event.type || ''
  const obj = event.data?.object || {}
  const status = String(obj.status || '')

  const shouldKick =
    type === 'customer.subscription.deleted' ||
    (type === 'customer.subscription.updated' && (status === 'canceled' || status === 'unpaid'))

  if (!shouldKick) {
    return NextResponse.json({ ok: true, ignored: type })
  }

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim()
  const botToken = process.env.TELEGRAM_VIP_BOT_TOKEN?.trim()
  const channelId = process.env.TELEGRAM_VIP_CHANNEL_ID?.trim()
  if (!secretKey || !botToken || !channelId) {
    return NextResponse.json({ ok: false, error: 'Server config incomplete' }, { status: 500 })
  }

  const meta = (obj.metadata as Record<string, string> | undefined) || {}
  let tgUserId = meta.telegram_user_id
  const nowSec = Math.floor(Date.now() / 1000)
  const periodEnd = typeof obj.current_period_end === 'number' ? obj.current_period_end : 0

  // Keep user on non-deleted updates if their paid period (e.g. annual 200 EUR/yr) has not expired yet;
  // customer.subscription.deleted means the subscription has definitively ended now.
  if (type !== 'customer.subscription.deleted' && status === 'canceled' && periodEnd > nowSec) {
    return NextResponse.json({ ok: true, note: 'Paid period still active until current_period_end' })
  }

  if (typeof obj.customer === 'string' && obj.customer.startsWith('cus_')) {
    const subsRes = await fetch(
      `https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(obj.customer)}&status=active&limit=5`,
      { headers: { Authorization: `Bearer ${secretKey}` }, cache: 'no-store' }
    )
    if (subsRes.ok) {
      const subsData = await subsRes.json()
      if (Array.isArray(subsData?.data) && subsData.data.length > 0) {
        return NextResponse.json({ ok: true, note: 'Customer still has another active subscription' })
      }
    }
  }

  if (!tgUserId && typeof obj.customer === 'string' && obj.customer.startsWith('cus_')) {
    const custRes = await fetch(
      `https://api.stripe.com/v1/customers/${encodeURIComponent(obj.customer)}`,
      { headers: { Authorization: `Bearer ${secretKey}` }, cache: 'no-store' }
    )
    if (custRes.ok) {
      const cust = await custRes.json()
      tgUserId = cust?.metadata?.telegram_user_id
    }
  }

  if (tgUserId && /^\d+$/.test(String(tgUserId))) {
    await kickFromVipChannel(botToken, channelId, String(tgUserId))
    return NextResponse.json({ ok: true, kicked_user: String(tgUserId) })
  }

  return NextResponse.json({ ok: true, note: 'No telegram_user_id bound to subscription' })
}

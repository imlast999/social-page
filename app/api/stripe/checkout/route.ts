import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  if (process.env.VIP_SIGNALS_ENABLED !== 'true') {
    return NextResponse.json(
      { ok: false, error: 'The VIP Signals channel is not available yet...' },
      { status: 503 }
    )
  }

  let requestedPlan: string = 'monthly'
  try {
    const body = await req.json()
    if (body && typeof body.plan === 'string' && body.plan.toLowerCase() === 'annual') {
      requestedPlan = 'annual'
    }
  } catch {
    // Empty or non-JSON body defaults to monthly plan
  }

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim()
  const monthlyPriceId = process.env.STRIPE_PRICE_ID?.trim() || 'price_1Un20TD6z58vFZynoBBwMbvl'
  const annualPriceId = process.env.STRIPE_ANNUAL_PRICE_ID?.trim() || 'price_1UnJHKD6z58vFZynLURpixAQ'
  const priceId = requestedPlan === 'annual' ? annualPriceId : monthlyPriceId
  if (!secretKey || !priceId) {
    return NextResponse.json(
      { ok: false, error: 'Stripe is not configured on the server.' },
      { status: 500 }
    )
  }

  const mode = process.env.STRIPE_CHECKOUT_MODE === 'payment' ? 'payment' : 'subscription'
  const origin =
    req.headers.get('origin') ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://imlast999.is-a.dev'

  const params = new URLSearchParams({
    mode,
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    success_url: `${origin}/lastedge/vip?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/lastedge#vip-signals`,
    allow_promotion_codes: requestedPlan === 'monthly' ? 'true' : 'false',
    payment_method_collection: 'if_required',
  })

  try {
    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    })

    const data = await stripeRes.json()
    if (!stripeRes.ok || !data?.url) {
      return NextResponse.json(
        { ok: false, error: data?.error?.message || 'Failed to create Stripe checkout session.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ ok: true, url: data.url })
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Network error communicating with Stripe.' },
      { status: 502 }
    )
  }
}

import type { Context } from '@netlify/functions'

const DODO_API_URL = 'https://api.dodopayments.com/v1'

interface CheckoutRequest {
  sessionId: string
  tier: 0 | 2 | 3
  tipAmount?: 300 | 500 | 1000
}

function getProductId(tier: 0 | 2 | 3): string {
  switch (tier) {
    case 2: return process.env.DODO_TIER2_PRODUCT_ID ?? ''
    case 3: return process.env.DODO_TIER3_PRODUCT_ID ?? ''
    case 0: return process.env.DODO_TIP_PRODUCT_ID ?? ''
  }
}

function getAmount(tier: 0 | 2 | 3, tipAmount?: number): number {
  switch (tier) {
    case 2: return 499
    case 3: return 999
    case 0: return tipAmount ?? 500
  }
}

function getSiteUrl(): string {
  return process.env.SITE_URL ?? 'https://klarrty.netlify.app'
}

export default async function handler(req: Request, _context: Context) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  }

  const apiKey = process.env.DODO_API_KEY
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Payment provider not configured' }), { status: 500 })
  }

  try {
    const body: CheckoutRequest = await req.json()
    const { sessionId, tier, tipAmount } = body

    const productId = getProductId(tier)
    const amount = getAmount(tier, tipAmount)
    const siteUrl = getSiteUrl()

    const successUrl = tier === 0
      ? `${siteUrl}/profile?tipped=true`
      : `${siteUrl}/payment/success?session_id=${sessionId}&tier=${tier}`
    const cancelUrl = `${siteUrl}/profile`

    const response = await fetch(`${DODO_API_URL}/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        product_id: productId,
        amount: amount,
        currency: 'USD',
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { sessionId, tier: String(tier) },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Dodo API error ${response.status}: ${errorText}`)
    }

    const data = await response.json()

    return new Response(JSON.stringify({ checkoutUrl: data.checkout_url ?? data.url }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}

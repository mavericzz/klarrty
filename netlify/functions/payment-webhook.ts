import type { Context } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'

function getSupabaseAdmin() {
  const url = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL ?? ''
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? ''
  return createClient(url, key)
}

export default async function handler(req: Request, _context: Context) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  }

  try {
    const payload = await req.json()

    const paymentId = payload.id ?? payload.payment_id
    const status = payload.status
    const metadata = payload.metadata ?? {}
    const sessionId = metadata.sessionId
    const tier = parseInt(metadata.tier ?? '0', 10)

    if (!sessionId || !paymentId) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400 })
    }

    if (status !== 'completed' && status !== 'succeeded' && status !== 'paid') {
      return new Response(JSON.stringify({ received: true }), { status: 200 })
    }

    const supabase = getSupabaseAdmin()

    await supabase.from('payments').upsert(
      {
        session_id: sessionId,
        tier,
        amount_cents: payload.amount ?? 0,
        currency: 'USD',
        status: 'completed',
        dodo_payment_id: paymentId,
        confirmed_at: new Date().toISOString(),
      },
      { onConflict: 'dodo_payment_id' }
    )

    if (tier === 2) {
      await supabase.from('sessions').update({ tier_2_paid: true }).eq('id', sessionId)
    } else if (tier === 3) {
      await supabase.from('sessions').update({ tier_3_paid: true }).eq('id', sessionId)
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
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

# Klarity Monetization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add tiered payments (Tier 2 = $4.99, Tier 3 = $9.99) via Dodo Payments, plus an optional tip jar ($3/$5/$10) after Tier 3.

**Architecture:** Dodo Payments checkout redirect flow. Two new serverless functions (create-checkout, payment-webhook). New `payments` table + columns on `sessions`. TierGate component updated with price display + payment redirect. New TipJar component + PaymentSuccess page.

**Tech Stack:** Dodo Payments API, Netlify serverless functions, Supabase, React + CSS Modules

---

### Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/002_payments.sql`

- [ ] **Step 1: Write the migration SQL**

```sql
-- Klarity Payments Schema

ALTER TABLE sessions ADD COLUMN tier_2_paid boolean DEFAULT false;
ALTER TABLE sessions ADD COLUMN tier_3_paid boolean DEFAULT false;

CREATE TABLE payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES sessions(id),
  tier int NOT NULL,
  amount_cents int NOT NULL,
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'pending',
  dodo_payment_id text,
  created_at timestamptz DEFAULT now(),
  confirmed_at timestamptz
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_payments_all" ON payments FOR ALL USING (true) WITH CHECK (true);
```

- [ ] **Step 2: Push migration to Supabase**

Run: `supabase db push --linked --dns-resolver https`
Expected: "Applying migration 002_payments.sql... Finished supabase db push."

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/002_payments.sql
git commit -m "feat: add payments table and tier_paid columns"
```

---

### Task 2: Update .env.example + .env

**Files:**
- Modify: `.env.example`

- [ ] **Step 1: Add Dodo env vars to .env.example**

Add these lines to the end of `.env.example`:

```
DODO_API_KEY=your-dodo-api-key
DODO_WEBHOOK_SECRET=your-dodo-webhook-secret
DODO_TIER2_PRODUCT_ID=your-tier2-product-id
DODO_TIER3_PRODUCT_ID=your-tier3-product-id
DODO_TIP_PRODUCT_ID=your-tip-product-id
SITE_URL=https://klarrty.netlify.app
```

- [ ] **Step 2: Commit**

```bash
git add .env.example
git commit -m "chore: add Dodo Payments env vars to .env.example"
```

---

### Task 3: Serverless Function — create-checkout

**Files:**
- Create: `netlify/functions/create-checkout.ts`

- [ ] **Step 1: Write the create-checkout function**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add netlify/functions/create-checkout.ts
git commit -m "feat: add create-checkout serverless function for Dodo Payments"
```

---

### Task 4: Serverless Function — payment-webhook

**Files:**
- Create: `netlify/functions/payment-webhook.ts`

- [ ] **Step 1: Write the webhook handler**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add netlify/functions/payment-webhook.ts
git commit -m "feat: add payment-webhook serverless function"
```

---

### Task 5: usePayment Hook

**Files:**
- Create: `src/hooks/usePayment.ts`

- [ ] **Step 1: Write the hook**

```typescript
import { useState, useCallback } from 'react'

interface UsePaymentReturn {
  readonly isRedirecting: boolean
  readonly createCheckout: (
    sessionId: string,
    tier: 0 | 2 | 3,
    tipAmount?: 300 | 500 | 1000
  ) => Promise<void>
}

export function usePayment(): UsePaymentReturn {
  const [isRedirecting, setIsRedirecting] = useState(false)

  const createCheckout = useCallback(
    async (sessionId: string, tier: 0 | 2 | 3, tipAmount?: 300 | 500 | 1000) => {
      setIsRedirecting(true)

      try {
        const response = await fetch('/.netlify/functions/create-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, tier, tipAmount }),
        })

        if (!response.ok) throw new Error('Failed to create checkout')

        const data = await response.json()
        window.location.href = data.checkoutUrl
      } catch {
        setIsRedirecting(false)
        throw new Error('Payment initialization failed')
      }
    },
    []
  )

  return { isRedirecting, createCheckout }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/hooks/usePayment.ts
git commit -m "feat: add usePayment hook for Dodo checkout flow"
```

---

### Task 6: Update useSession Hook

**Files:**
- Modify: `src/hooks/useSession.ts`

- [ ] **Step 1: Add tier payment state**

Add `tier2Paid` and `tier3Paid` to the hook state:

In the state declarations (after `profileUnlocked` state), add:
```typescript
const [tier2Paid, setTier2Paid] = useState(false)
const [tier3Paid, setTier3Paid] = useState(false)
```

In `loadExistingSession`, after `setProfileUnlocked(session.profile_unlocked)`, add:
```typescript
setTier2Paid(session.tier_2_paid ?? false)
setTier3Paid(session.tier_3_paid ?? false)
```

Add a `checkPaymentStatus` callback:
```typescript
const checkPaymentStatus = useCallback(async (tier: 2 | 3): Promise<boolean> => {
  if (!sessionId) return false
  const session = await getSession(sessionId)
  if (!session) return false
  const paid = tier === 2 ? session.tier_2_paid : session.tier_3_paid
  if (paid) {
    if (tier === 2) setTier2Paid(true)
    if (tier === 3) setTier3Paid(true)
  }
  return paid ?? false
}, [sessionId])
```

Add `tier2Paid`, `tier3Paid`, and `checkPaymentStatus` to the return object.

Update the `UseSessionReturn` interface to include:
```typescript
readonly tier2Paid: boolean
readonly tier3Paid: boolean
readonly checkPaymentStatus: (tier: 2 | 3) => Promise<boolean>
```

- [ ] **Step 2: Verify build**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useSession.ts
git commit -m "feat: add tier payment state to useSession hook"
```

---

### Task 7: Update TierGate Component

**Files:**
- Modify: `src/components/TierGate/TierGate.tsx`
- Modify: `src/components/TierGate/TierGate.module.css`

- [ ] **Step 1: Update TierGate props and rendering**

Replace the entire `TierGate.tsx`:

```typescript
import { useCallback } from 'react'
import { useSession } from '../../hooks/useSession'
import { usePayment } from '../../hooks/usePayment'
import styles from './TierGate.module.css'

interface TierGateProps {
  nextTier: 2 | 3
  onContinue: () => void
}

interface TierContent {
  readonly heading: string
  readonly description: string
  readonly previews: readonly string[]
  readonly price: string
}

const TIER_CONTENT: Record<2 | 3, TierContent> = {
  2: {
    heading: 'Go Deeper',
    description:
      'You have scratched the surface. Tier 2 peels back the layer most people never examine — your relationships, career patterns, and the mask you wear for the world.',
    previews: ['Relationship', 'Career', 'The Mask'],
    price: '$4.99',
  },
  3: {
    heading: 'Final Descent',
    description:
      'This is the last layer. Tier 3 confronts your shadow, what you are running from, and the truth you have been avoiding. Few make it here.',
    previews: ['Shadow', 'Running From', 'Truth'],
    price: '$9.99',
  },
}

function TierGate({ nextTier, onContinue }: TierGateProps) {
  const content = TIER_CONTENT[nextTier]
  const { sessionId, tier2Paid, tier3Paid } = useSession()
  const { isRedirecting, createCheckout } = usePayment()

  const isPaid = nextTier === 2 ? tier2Paid : tier3Paid

  const handleClick = useCallback(async () => {
    if (isPaid) {
      onContinue()
      return
    }

    if (!sessionId) return

    try {
      await createCheckout(sessionId, nextTier)
    } catch {
      // Payment creation failed — user stays on page
    }
  }, [isPaid, onContinue, sessionId, nextTier, createCheckout])

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>{content.heading}</h2>
      <p className={styles.description}>{content.description}</p>

      <ul className={styles.previewList}>
        {content.previews.map((name) => (
          <li key={name} className={styles.previewItem}>
            {name}
          </li>
        ))}
      </ul>

      {!isPaid && (
        <p className={styles.price}>{content.price}</p>
      )}

      <button
        className={styles.ctaButton}
        onClick={handleClick}
        disabled={isRedirecting}
        type="button"
      >
        {isRedirecting
          ? 'Redirecting...'
          : isPaid
            ? 'Continue'
            : `Unlock for ${content.price}`}
      </button>
    </div>
  )
}

export default TierGate
```

- [ ] **Step 2: Add price styling to TierGate.module.css**

Add this before `.ctaButton`:

```css
.price {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: var(--weight-light);
  color: var(--color-accent);
  margin: 0;
  letter-spacing: -0.02em;
}
```

- [ ] **Step 3: Verify build**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 4: Commit**

```bash
git add src/components/TierGate/TierGate.tsx src/components/TierGate/TierGate.module.css
git commit -m "feat: add payment flow to TierGate with price display"
```

---

### Task 8: TipJar Component

**Files:**
- Create: `src/components/TipJar/TipJar.tsx`
- Create: `src/components/TipJar/TipJar.module.css`
- Create: `src/components/TipJar/index.ts`

- [ ] **Step 1: Write TipJar component**

`src/components/TipJar/TipJar.tsx`:
```typescript
import { useState, useCallback } from 'react'
import { useSession } from '../../hooks/useSession'
import { usePayment } from '../../hooks/usePayment'
import styles from './TipJar.module.css'

const TIP_AMOUNTS = [
  { label: '$3', cents: 300 as const },
  { label: '$5', cents: 500 as const },
  { label: '$10', cents: 1000 as const },
]

function TipJar() {
  const { sessionId } = useSession()
  const { isRedirecting, createCheckout } = usePayment()
  const [hasTipped, setHasTipped] = useState(false)

  const handleTip = useCallback(
    async (cents: 300 | 500 | 1000) => {
      if (!sessionId) return
      try {
        await createCheckout(sessionId, 0, cents)
      } catch {
        // Tip checkout failed
      }
    },
    [sessionId, createCheckout]
  )

  if (hasTipped) {
    return (
      <div className={styles.container}>
        <p className={styles.thanks}>Thank you.</p>
      </div>
    )
  }

  // Check URL for tipped param (returning from Dodo)
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tipped') === 'true') {
    setHasTipped(true)
    return (
      <div className={styles.container}>
        <p className={styles.thanks}>Thank you.</p>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.heading}>If this meant something</h3>
      <div className={styles.buttons}>
        {TIP_AMOUNTS.map((tip) => (
          <button
            key={tip.cents}
            className={styles.tipButton}
            onClick={() => handleTip(tip.cents)}
            disabled={isRedirecting}
            type="button"
          >
            {tip.label}
          </button>
        ))}
      </div>
      <p className={styles.subtext}>No pressure. No gate. Just gratitude.</p>
    </div>
  )
}

export default TipJar
```

- [ ] **Step 2: Write TipJar CSS**

`src/components/TipJar/TipJar.module.css`:
```css
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-5);
  padding: var(--space-10) var(--space-6);
  position: relative;
}

.container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 30%;
  right: 30%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--color-border-hover), transparent);
}

.heading {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: var(--weight-light);
  font-style: italic;
  color: var(--color-text-muted);
  margin: 0;
}

.buttons {
  display: flex;
  gap: var(--space-3);
}

.tipButton {
  font-family: var(--font-body);
  font-size: var(--text-body);
  font-weight: var(--weight-semibold);
  color: var(--color-text-muted);
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  padding: var(--space-3) var(--space-6);
  cursor: pointer;
  transition:
    border-color var(--transition-normal),
    color var(--transition-normal),
    background-color var(--transition-normal);
}

.tipButton:hover {
  border-color: var(--color-progress);
  color: var(--color-progress);
  background: rgba(201, 148, 74, 0.08);
}

.subtext {
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--color-text-ghost);
  margin: 0;
}

.thanks {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: var(--weight-light);
  font-style: italic;
  color: var(--color-progress);
  margin: 0;
}
```

- [ ] **Step 3: Write index.ts**

`src/components/TipJar/index.ts`:
```typescript
export { default } from './TipJar'
```

- [ ] **Step 4: Commit**

```bash
git add src/components/TipJar/
git commit -m "feat: add TipJar component with $3/$5/$10 tip options"
```

---

### Task 9: PaymentSuccess Page

**Files:**
- Create: `src/pages/PaymentSuccess/PaymentSuccess.tsx`
- Create: `src/pages/PaymentSuccess/PaymentSuccess.module.css`

- [ ] **Step 1: Write PaymentSuccess page**

`src/pages/PaymentSuccess/PaymentSuccess.tsx`:
```typescript
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import styles from './PaymentSuccess.module.css'

function PaymentSuccess() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { checkPaymentStatus } = useSession()
  const [status, setStatus] = useState<'checking' | 'confirmed' | 'timeout'>('checking')

  const sessionId = searchParams.get('session_id')
  const tier = parseInt(searchParams.get('tier') ?? '0', 10) as 2 | 3

  const pollPayment = useCallback(async () => {
    if (!sessionId || (tier !== 2 && tier !== 3)) {
      navigate('/')
      return
    }

    for (let i = 0; i < 10; i++) {
      const paid = await checkPaymentStatus(tier)
      if (paid) {
        setStatus('confirmed')
        setTimeout(() => navigate('/quiz'), 1500)
        return
      }
      await new Promise((r) => setTimeout(r, 1000))
    }

    setStatus('timeout')
  }, [sessionId, tier, checkPaymentStatus, navigate])

  useEffect(() => {
    pollPayment()
  }, [pollPayment])

  const handleContinue = useCallback(() => {
    navigate('/quiz')
  }, [navigate])

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {status === 'checking' && (
          <p className={styles.statusText}>Confirming payment...</p>
        )}
        {status === 'confirmed' && (
          <>
            <p className={styles.confirmedText}>Payment confirmed</p>
            <p className={styles.subtext}>Starting your descent...</p>
          </>
        )}
        {status === 'timeout' && (
          <>
            <p className={styles.statusText}>Payment is still processing</p>
            <button
              className={styles.continueButton}
              onClick={handleContinue}
              type="button"
            >
              Continue anyway
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default PaymentSuccess
```

- [ ] **Step 2: Write PaymentSuccess CSS**

`src/pages/PaymentSuccess/PaymentSuccess.module.css`:
```css
.page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background-color: var(--color-bg);
}

.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-5);
  text-align: center;
}

.statusText {
  font-family: var(--font-display);
  font-size: var(--text-question);
  font-weight: var(--weight-light);
  font-style: italic;
  color: var(--color-text-muted);
  margin: 0;
  animation: pulseGlow 3s ease-in-out infinite;
}

.confirmedText {
  font-family: var(--font-display);
  font-size: var(--text-profile-title);
  font-weight: var(--weight-light);
  color: var(--color-progress);
  margin: 0;
}

.subtext {
  font-family: var(--font-display);
  font-size: var(--text-card);
  font-weight: var(--weight-light);
  font-style: italic;
  color: var(--color-text-muted);
  margin: 0;
}

.continueButton {
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
  letter-spacing: 2px;
  color: var(--color-accent);
  background: transparent;
  border: 1px solid var(--color-border-accent);
  border-radius: var(--radius-pill);
  padding: 14px var(--space-8);
  cursor: pointer;
  transition:
    background-color var(--transition-normal),
    color var(--transition-normal);
}

.continueButton:hover {
  background: var(--color-accent);
  color: var(--color-bg);
}

@keyframes pulseGlow {
  0%, 100% { opacity: 0.3; text-shadow: none; }
  50% { opacity: 1; text-shadow: 0 0 40px var(--color-accent-glow); }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/pages/PaymentSuccess/
git commit -m "feat: add PaymentSuccess page with polling confirmation"
```

---

### Task 10: Update Router

**Files:**
- Modify: `src/router.tsx`

- [ ] **Step 1: Add PaymentSuccess route**

Add import at top:
```typescript
import PaymentSuccess from './pages/PaymentSuccess/PaymentSuccess'
```

Add route before the referral route:
```typescript
{ path: '/payment/success', element: <PaymentSuccess /> },
```

- [ ] **Step 2: Commit**

```bash
git add src/router.tsx
git commit -m "feat: add /payment/success route"
```

---

### Task 11: Update ProfilePage with TipJar

**Files:**
- Modify: `src/pages/ProfilePage/ProfilePage.tsx`

- [ ] **Step 1: Add TipJar import and render**

Add import at top:
```typescript
import TipJar from '../../components/TipJar'
```

After the Tier 3 final share CTA `</div>`, add the TipJar:

Change the tier 3 block from:
```tsx
) : (
  <div className={styles.finalCta}>
    ...
  </div>
)}
```

To:
```tsx
) : (
  <>
    <div className={styles.finalCta}>
      <p className={styles.finalCtaText}>
        Send this to someone who needs to hear the truth about themselves
      </p>
      <button
        className={styles.shareButton}
        onClick={handleFinalShare}
        type="button"
      >
        Share Profile
      </button>
    </div>
    <TipJar />
  </>
)}
```

- [ ] **Step 2: Do the same in RevealPage**

Add `import TipJar from '../../components/TipJar'` and wrap the tier 3 block the same way.

- [ ] **Step 3: Verify build**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 4: Commit**

```bash
git add src/pages/ProfilePage/ProfilePage.tsx src/pages/RevealPage/RevealPage.tsx
git commit -m "feat: add TipJar to ProfilePage and RevealPage after Tier 3"
```

---

### Task 12: Build, Test, Deploy

- [ ] **Step 1: Run all tests**

Run: `npx vitest run`
Expected: All tests pass

- [ ] **Step 2: Build**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 3: Deploy to Netlify**

Run: `netlify deploy --prod --dir=dist`
Expected: Deploy succeeds

- [ ] **Step 4: Push to GitHub**

```bash
git push origin main
```

---

## Parallelization

```
Task 1 (DB) → sequential first
[Task 2 ∥ Task 3 ∥ Task 4 ∥ Task 5] — all independent
Task 6 (useSession update) — depends on Task 1 schema
Task 7 (TierGate) — depends on Task 5 + 6
Task 8 (TipJar) — depends on Task 5
Task 9 (PaymentSuccess) — depends on Task 6
Task 10 (Router) — depends on Task 9
Task 11 (Pages) — depends on Task 7 + 8
Task 12 (Deploy) — depends on all above
```

## Dodo Payments Setup Checklist

Before any of this works end-to-end:
1. Create account at dodopayments.com
2. Create product: "Klarity Tier 2 — Go Deeper" ($4.99)
3. Create product: "Klarity Tier 3 — Final Descent" ($9.99)
4. Create product: "Klarity Tip" (variable)
5. Copy API key → `DODO_API_KEY`
6. Copy webhook secret → `DODO_WEBHOOK_SECRET`
7. Copy product IDs → `DODO_TIER2_PRODUCT_ID`, `DODO_TIER3_PRODUCT_ID`, `DODO_TIP_PRODUCT_ID`
8. Set webhook URL in Dodo dashboard: `https://klarrty.netlify.app/.netlify/functions/payment-webhook`
9. Add all env vars to `.env` and `netlify env:set` each one

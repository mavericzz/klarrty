# Klarity — Monetization Design Spec

## Overview

Add tiered payments to Klarity using Dodo Payments. Tier 1 remains free with share-to-unlock. Tier 2 ($4.99) and Tier 3 ($9.99) require one-time payments. Optional tip jar after Tier 3 completion.

## Pricing Structure

| Tier | Price | Gate |
|------|-------|------|
| Tier 1: The Surface (Q1-30) | Free | Share-to-unlock for full profile |
| Tier 2: The Depths (Q31-60) | $4.99 one-time | Payment required before starting |
| Tier 3: The Abyss (Q61-90) | $9.99 one-time | Payment required before starting |
| Tip Jar | $3 / $5 / $10 | Optional, shown after Tier 3 profile |

## Payment Provider

**Dodo Payments** (dodopayments.com)
- Checkout redirect flow (no embedded forms, no PCI scope)
- Webhook for payment confirmation
- Env vars: `DODO_API_KEY`, `DODO_WEBHOOK_SECRET`
- 3 products to create in Dodo dashboard:
  - "Klarity Tier 2 — Go Deeper" ($4.99)
  - "Klarity Tier 3 — Final Descent" ($9.99)
  - "Klarity Tip" (variable amount: $3/$5/$10)
- Product IDs stored in env vars: `DODO_TIER2_PRODUCT_ID`, `DODO_TIER3_PRODUCT_ID`, `DODO_TIP_PRODUCT_ID`

## User Flow

### Tier 2 Payment Flow

1. User completes Tier 1, sees full 4-section profile
2. TierGate component shows: "Go Deeper" heading, 3 section previews, **$4.99** price, "Unlock" button
3. User clicks "Unlock for $4.99"
4. App calls `POST /.netlify/functions/create-checkout` with `{sessionId, tier: 2}`
5. Serverless function creates Dodo checkout session with success/cancel URLs
6. User redirected to Dodo Payments hosted checkout
7. After payment: Dodo redirects to `/payment/success?session_id=X&tier=2`
8. Payment success page verifies payment, updates Supabase, starts Tier 2 quiz
9. Dodo sends webhook → `/.netlify/functions/payment-webhook` → marks payment confirmed in Supabase

### Tier 3 Payment Flow

Same as Tier 2 but with $9.99 and tier=3.

### Tip Jar Flow

1. User completes Tier 3, sees full 10-section profile
2. Below the final share CTA: "If this meant something, leave a truth" section
3. Three tip buttons: $3 / $5 / $10
4. Click → same Dodo checkout redirect flow
5. After payment: redirect back to `/profile` with thank-you toast
6. No gate — profile stays visible regardless

## Data Model Changes

### New table: `payments`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| session_id | uuid | FK → sessions.id |
| tier | int | 2, 3, or 0 (tip) |
| amount_cents | int | 499, 999, 300/500/1000 |
| currency | text | 'USD' |
| status | text | 'pending', 'completed', 'failed' |
| dodo_payment_id | text | Dodo's payment reference |
| created_at | timestamptz | |
| confirmed_at | timestamptz, nullable | When webhook confirmed |

### sessions table additions

| Column | Type | Notes |
|--------|------|-------|
| tier_2_paid | boolean | default false |
| tier_3_paid | boolean | default false |

RLS: Same permissive policy as other tables (MVP).

## Serverless Functions

### `POST /.netlify/functions/create-checkout`

**Input:** `{sessionId: string, tier: 2 | 3 | 0, tipAmount?: 300 | 500 | 1000}`

**Action:**
1. Look up product ID from env vars based on tier
2. Create Dodo Payments checkout session:
   - Product ID
   - Amount (for tips, use tipAmount)
   - Success URL: `{SITE_URL}/payment/success?session_id={sessionId}&tier={tier}`
   - Cancel URL: `{SITE_URL}/profile`
   - Metadata: `{sessionId, tier}`
3. Insert `payments` row with status 'pending'
4. Return `{checkoutUrl: string}`

**Error handling:** Return 500 with error message if Dodo API fails.

### `POST /.netlify/functions/payment-webhook`

**Input:** Dodo webhook payload

**Action:**
1. Verify webhook signature using `DODO_WEBHOOK_SECRET`
2. Extract payment ID and metadata (sessionId, tier)
3. Update `payments` row: status → 'completed', confirmed_at → now()
4. Update `sessions` row: set `tier_2_paid` or `tier_3_paid` to true
5. Return 200

**Error handling:** Return 400 for invalid signature, 500 for processing errors.

## New Route

### Payment Success Page (`/payment/success`)

- Extracts `session_id` and `tier` from URL params
- Polls Supabase for payment confirmation (max 10 seconds, 1s intervals)
- If confirmed: shows success message, navigates to `/quiz` to start the paid tier
- If timeout: shows "Payment processing..." with "Continue anyway" link
- Minimal UI — just a centered confirmation with the dark aesthetic

## Component Changes

### TierGate (updated)

- Add `price` display: "$4.99" / "$9.99" based on nextTier
- Change CTA text to "Unlock for $4.99" / "Unlock for $9.99"
- Add `isPaid` prop — if already paid, show "Continue" instead of price
- On click when unpaid: call `createCheckout()` and redirect to Dodo
- On click when paid: call `onContinue()` as before

### ProfilePage / RevealPage (updated)

- Pass `tier_2_paid` / `tier_3_paid` from useSession to TierGate
- After Tier 3 profile: show TipJar component

### New component: TipJar

- Shows after Tier 3 profile, below the share CTA
- Heading: "If this meant something"
- Three pill buttons: "$3" / "$5" / "$10"
- Subtext: "No pressure. No gate. Just gratitude."
- On click: call createCheckout with tier=0 and tipAmount
- After tip: show "Thank you" inline (no redirect needed — just optimistic UI)

## Hook Changes

### useSession (updated)

- Add `tier2Paid: boolean` and `tier3Paid: boolean` to return
- Load from Supabase session on mount
- Add `checkPaymentStatus(tier: 2 | 3): Promise<boolean>` — checks Supabase

### New: usePayment hook

- `createCheckout(sessionId: string, tier: 2 | 3 | 0, tipAmount?: number): Promise<string>` — calls serverless function, returns checkout URL
- `isRedirecting: boolean` — loading state while creating checkout

## File Changes Summary

| Action | File |
|--------|------|
| Create | `netlify/functions/create-checkout.ts` |
| Create | `netlify/functions/payment-webhook.ts` |
| Create | `supabase/migrations/002_payments.sql` |
| Create | `src/hooks/usePayment.ts` |
| Create | `src/components/TipJar/TipJar.tsx` |
| Create | `src/components/TipJar/TipJar.module.css` |
| Create | `src/components/TipJar/index.ts` |
| Create | `src/pages/PaymentSuccess/PaymentSuccess.tsx` |
| Create | `src/pages/PaymentSuccess/PaymentSuccess.module.css` |
| Update | `src/router.tsx` — add `/payment/success` route |
| Update | `src/hooks/useSession.ts` — add tier payment state |
| Update | `src/components/TierGate/TierGate.tsx` — add price + payment flow |
| Update | `src/components/TierGate/TierGate.module.css` — price styling |
| Update | `src/pages/RevealPage/RevealPage.tsx` — pass payment state to TierGate |
| Update | `src/pages/ProfilePage/ProfilePage.tsx` — add TipJar, pass payment state |
| Update | `.env.example` — add Dodo env vars |

## Setup Required Before Implementation

1. Create Dodo Payments account at dodopayments.com
2. Create 3 products in Dodo dashboard
3. Get API key, webhook secret, product IDs
4. Set webhook endpoint URL to `https://klarrty.netlify.app/.netlify/functions/payment-webhook`
5. Add env vars to `.env` and Netlify

## Verification Plan

1. Tier 1 flow unchanged — free, share-to-unlock works
2. TierGate shows price for Tier 2/3 when unpaid
3. Clicking "Unlock" redirects to Dodo checkout
4. After payment: redirected to success page → quiz starts
5. Webhook confirms payment in Supabase
6. Returning user sees "Continue" instead of price (already paid)
7. Tip jar buttons redirect to checkout, return to profile
8. Tip jar is purely optional — no gates

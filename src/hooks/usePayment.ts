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

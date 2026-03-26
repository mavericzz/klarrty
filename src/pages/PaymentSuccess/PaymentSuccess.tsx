import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import styles from './PaymentSuccess.module.css'

type PaymentState = 'checking' | 'confirmed' | 'timeout'

const MAX_POLL_ATTEMPTS = 10
const POLL_INTERVAL_MS = 1000
const REDIRECT_DELAY_MS = 1500

function isValidTier(value: string | null): value is '2' | '3' {
  return value === '2' || value === '3'
}

function PaymentSuccess() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { sessionId, checkPaymentStatus } = useSession()

  const sessionIdParam = searchParams.get('session_id')
  const tierParam = searchParams.get('tier')

  const [paymentState, setPaymentState] = useState<PaymentState>('checking')
  const pollCountRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hasStartedPolling = useRef(false)

  // Redirect if missing or invalid params
  useEffect(() => {
    if (!sessionIdParam || !isValidTier(tierParam)) {
      navigate('/', { replace: true })
    }
  }, [sessionIdParam, tierParam, navigate])

  const stopPolling = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // Poll for payment confirmation
  useEffect(() => {
    if (!sessionId || !isValidTier(tierParam) || hasStartedPolling.current) {
      return
    }

    hasStartedPolling.current = true
    const tier = Number(tierParam) as 2 | 3

    timerRef.current = setInterval(async () => {
      pollCountRef.current += 1

      try {
        const confirmed = await checkPaymentStatus(tier)

        if (confirmed) {
          stopPolling()
          setPaymentState('confirmed')
          return
        }
      } catch {
        // Poll failed -- continue attempting
      }

      if (pollCountRef.current >= MAX_POLL_ATTEMPTS) {
        stopPolling()
        setPaymentState('timeout')
      }
    }, POLL_INTERVAL_MS)

    return stopPolling
  }, [sessionId, tierParam, checkPaymentStatus, stopPolling])

  // Navigate to quiz after confirmation
  useEffect(() => {
    if (paymentState !== 'confirmed') return

    const timer = setTimeout(() => {
      navigate('/quiz', { replace: true })
    }, REDIRECT_DELAY_MS)

    return () => clearTimeout(timer)
  }, [paymentState, navigate])

  const handleContinueAnyway = useCallback(() => {
    navigate('/quiz', { replace: true })
  }, [navigate])

  if (!sessionIdParam || !isValidTier(tierParam)) {
    return null
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        {paymentState === 'checking' && (
          <p className={styles.checkingText}>Confirming payment...</p>
        )}

        {paymentState === 'confirmed' && (
          <>
            <p className={styles.confirmedText}>Payment confirmed</p>
            <p className={styles.subtext}>Starting your descent...</p>
          </>
        )}

        {paymentState === 'timeout' && (
          <>
            <p className={styles.timeoutHeading}>Payment is still processing</p>
            <p className={styles.subtext}>
              Your payment may take a moment to finalize.
            </p>
            <button
              className={styles.continueButton}
              onClick={handleContinueAnyway}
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

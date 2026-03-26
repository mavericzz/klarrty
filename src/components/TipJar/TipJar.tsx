import { useState, useCallback, useEffect, useMemo } from 'react'
import { useSession } from '../../hooks/useSession'
import { usePayment } from '../../hooks/usePayment'
import styles from './TipJar.module.css'

type TipAmount = 300 | 500 | 1000

interface TipOption {
  readonly label: string
  readonly cents: TipAmount
}

const TIP_OPTIONS: readonly TipOption[] = [
  { label: '$3', cents: 300 },
  { label: '$5', cents: 500 },
  { label: '$10', cents: 1000 },
]

function TipJar() {
  const { sessionId } = useSession()
  const { isRedirecting, createCheckout } = usePayment()
  const [hasTipped, setHasTipped] = useState(false)

  const tippedFromUrl = useMemo(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('tipped') === 'true'
  }, [])

  // Sync URL param into state so re-renders stay stable
  useEffect(() => {
    if (tippedFromUrl && !hasTipped) {
      setHasTipped(true)
    }
  }, [tippedFromUrl, hasTipped])

  const handleTip = useCallback(
    async (cents: TipAmount) => {
      if (!sessionId) return
      try {
        await createCheckout(sessionId, 0, cents)
      } catch {
        // Payment initialization failed -- button re-enables via isRedirecting
      }
    },
    [sessionId, createCheckout],
  )

  if (tippedFromUrl || hasTipped) {
    return (
      <div className={styles.container}>
        <p className={styles.thankYou}>Thank you.</p>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.heading}>If this meant something</h3>

      <div className={styles.pillRow}>
        {TIP_OPTIONS.map((option) => (
          <button
            key={option.cents}
            className={styles.pillButton}
            onClick={() => handleTip(option.cents)}
            disabled={isRedirecting}
            type="button"
            aria-label={`Tip ${option.label}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <p className={styles.subtext}>
        No pressure. No gate. Just gratitude.
      </p>
    </div>
  )
}

export default TipJar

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
      // Payment creation failed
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

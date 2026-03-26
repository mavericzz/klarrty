import styles from './TierGate.module.css'

interface TierGateProps {
  nextTier: 2 | 3
  onContinue: () => void
}

interface TierContent {
  readonly heading: string
  readonly description: string
  readonly previews: readonly string[]
}

const TIER_CONTENT: Record<2 | 3, TierContent> = {
  2: {
    heading: 'Go Deeper',
    description:
      'You have scratched the surface. Tier 2 peels back the layer most people never examine — your relationships, career patterns, and the mask you wear for the world.',
    previews: ['Relationship', 'Career', 'The Mask'],
  },
  3: {
    heading: 'Final Descent',
    description:
      'This is the last layer. Tier 3 confronts your shadow, what you are running from, and the truth you have been avoiding. Few make it here.',
    previews: ['Shadow', 'Running From', 'Truth'],
  },
}

function TierGate({ nextTier, onContinue }: TierGateProps) {
  const content = TIER_CONTENT[nextTier]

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

      <button
        className={styles.ctaButton}
        onClick={onContinue}
        type="button"
      >
        {content.heading}
      </button>
    </div>
  )
}

export default TierGate

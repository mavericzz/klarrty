import type { Phase } from '../../engines/types'
import styles from './ProgressBar.module.css'

interface ProgressBarProps {
  current: number
  total: number
  phase: Phase
}

const PHASE_LABELS: Record<string, string> = {
  warmup: 'The Surface',
  crack: 'The Crack',
  mirror: 'Identity Mirror',
  depths: 'The Depths',
  abyss: 'The Abyss',
  tier_complete: 'Complete',
  complete: 'Complete',
}

function ProgressBar({ current, total, phase }: ProgressBarProps) {
  const level = Math.min(current + 1, total)
  const percentage = Math.min((current / total) * 100, 100)
  const phaseLabel = PHASE_LABELS[phase] ?? phase

  const phaseClassName = phase === 'crack'
    ? `${styles.phase} ${styles.phaseCrack}`
    : styles.phase

  return (
    <div className={styles.container}>
      <div className={styles.labels}>
        <span className={styles.level}>Level {level} of {total}</span>
        <span className={phaseClassName}>{phaseLabel}</span>
      </div>
      <div className={styles.track}>
        <div
          className={styles.fill}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

export default ProgressBar

import type { Profile } from '../../engines/types'
import ProfileSection from '../ProfileSection'
import styles from './BlurredReveal.module.css'

interface BlurredRevealProps {
  profile: Profile
  unlocked: boolean
  onShareClick: () => void
}

const SECTION_ORDER: ReadonlyArray<{ key: keyof Profile['narrative']; label: string }> = [
  { key: 'core', label: 'Core' },
  { key: 'drives', label: 'Drives' },
  { key: 'blind_spots', label: 'Blind Spots' },
  { key: 'the_gap', label: 'The Gap' },
  { key: 'relationship', label: 'Relationship' },
  { key: 'career', label: 'Career' },
  { key: 'mask', label: 'The Mask' },
  { key: 'shadow', label: 'Shadow' },
  { key: 'running_from', label: 'Running From' },
  { key: 'truth', label: 'Truth' },
]

function BlurredReveal({ profile, unlocked, onShareClick }: BlurredRevealProps) {
  const coreSection = SECTION_ORDER[0]
  const remainingSections = SECTION_ORDER.slice(1).filter(
    (s) => profile.narrative[s.key] !== undefined
  )

  const blurredClasses = [
    styles.blurredContent,
    unlocked ? styles.blurredContentUnlocked : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={styles.container}>
      <p className={styles.eyebrow}>Your Klarity Profile</p>
      <h2 className={styles.title}>{profile.title}</h2>

      <div className={styles.sections}>
        <ProfileSection
          label={coreSection.label}
          content={profile.narrative[coreSection.key] ?? ''}
        />

        <div className={styles.blurredWrapper}>
          <div className={blurredClasses}>
            {remainingSections.map((section) => (
              <ProfileSection
                key={section.key}
                label={section.label}
                content={profile.narrative[section.key] ?? ''}
              />
            ))}
          </div>

          {!unlocked && (
            <div className={styles.lockOverlay}>
              <p className={styles.lockText}>
                Share your journey to unlock your full profile.
              </p>
              <button
                className={styles.shareButton}
                onClick={onShareClick}
                type="button"
              >
                Share &amp; Unlock
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default BlurredReveal

import { useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import { useQuizEngine } from '../../hooks/useQuizEngine'
import { useReferral } from '../../hooks/useReferral'
import ProfileSection from '../../components/ProfileSection'
import TierGate from '../../components/TierGate'
import TipJar from '../../components/TipJar'
import type { ProfileNarrative } from '../../engines/types'
import styles from './ProfilePage.module.css'

const SECTION_LABELS: ReadonlyArray<{
  readonly key: keyof ProfileNarrative
  readonly label: string
}> = [
  { key: 'core', label: 'CORE IDENTITY' },
  { key: 'drives', label: 'WHAT DRIVES YOU' },
  { key: 'blind_spots', label: 'YOUR BLIND SPOTS' },
  { key: 'the_gap', label: 'THE GAP' },
  { key: 'relationship', label: 'YOUR RELATIONSHIP PATTERN' },
  { key: 'career', label: 'YOUR CAREER BLIND SPOT' },
  { key: 'mask', label: 'THE MASK YOU WEAR' },
  { key: 'shadow', label: 'YOUR SHADOW SELF' },
  { key: 'running_from', label: 'WHAT YOU\'RE RUNNING FROM' },
  { key: 'truth', label: 'THE TRUTH YOU\'RE NOT READY FOR' },
]

function ProfilePage() {
  const navigate = useNavigate()
  const {
    sessionId,
    profile,
    profileTier,
    profileUnlocked,
    isLoading,
  } = useSession()
  const { startNextTier } = useQuizEngine({ sessionId })
  const { shareProfile } = useReferral()

  useEffect(() => {
    if (isLoading) return

    if (!sessionId || !profile) {
      navigate('/')
      return
    }

    if (!profileUnlocked) {
      navigate('/reveal')
    }
  }, [sessionId, profile, profileUnlocked, isLoading, navigate])

  const handleContinue = useCallback(() => {
    startNextTier()
    navigate('/quiz')
  }, [startNextTier, navigate])

  const handleFinalShare = useCallback(async () => {
    if (!sessionId) return
    try {
      await shareProfile(sessionId)
    } catch {
      // Share failed or was cancelled
    }
  }, [sessionId, shareProfile])

  if (isLoading || !profile) {
    return <div className={styles.page} />
  }

  const availableSections = SECTION_LABELS.filter(
    (s) => profile.narrative[s.key] !== undefined
  )

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <h1 className={styles.title}>{profile.title}</h1>

        <div className={styles.sections}>
          {availableSections.map((section) => (
            <ProfileSection
              key={section.key}
              label={section.label}
              content={profile.narrative[section.key] ?? ''}
            />
          ))}
        </div>

        {profileTier < 3 ? (
          <TierGate
            nextTier={(profileTier + 1) as 2 | 3}
            onContinue={handleContinue}
          />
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
      </div>
    </div>
  )
}

export default ProfilePage

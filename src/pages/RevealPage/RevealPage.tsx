import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import { useQuizEngine } from '../../hooks/useQuizEngine'
import { useReferral } from '../../hooks/useReferral'
import BlurredReveal from '../../components/BlurredReveal'
import ProfileSection from '../../components/ProfileSection'
import TierGate from '../../components/TierGate'
import TipJar from '../../components/TipJar'
import type { ProfileNarrative, Tier } from '../../engines/types'
import styles from './RevealPage.module.css'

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

const PROCESSING_MESSAGES: Record<Tier, string> = {
  1: 'Building your identity profile...',
  2: 'Reconstructing your profile...',
  3: 'The full picture emerges...',
}

function RevealPage() {
  const navigate = useNavigate()
  const {
    sessionId,
    profile,
    profileTier,
    profileUnlocked,
    generateAndSaveProfile,
    unlockProfile,
  } = useSession()
  const { state, startNextTier } = useQuizEngine({ sessionId })
  const { shareProfile } = useReferral()
  const [isGenerating, setIsGenerating] = useState(false)
  const [hasGenerated, setHasGenerated] = useState(false)

  useEffect(() => {
    if (!sessionId) {
      navigate('/')
    }
  }, [sessionId, navigate])

  useEffect(() => {
    if (hasGenerated || isGenerating) return
    if (state.answers.length === 0) return

    setIsGenerating(true)
    generateAndSaveProfile(
      state.answers,
      state.traitVector,
      state.tier,
      profile ?? undefined,
    )
      .then(() => {
        setHasGenerated(true)
      })
      .catch(() => {
        // Profile generation failed -- stay on page
      })
      .finally(() => {
        setIsGenerating(false)
      })
  }, [
    hasGenerated,
    isGenerating,
    state.answers,
    state.traitVector,
    state.tier,
    profile,
    generateAndSaveProfile,
  ])

  const handleShareUnlock = useCallback(async () => {
    if (!sessionId) return
    try {
      await shareProfile(sessionId)
      await unlockProfile()
    } catch {
      // Share failed or was cancelled
    }
  }, [sessionId, shareProfile, unlockProfile])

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

  if (!sessionId) {
    return null
  }

  // Processing screen
  if (!profile || isGenerating) {
    const message = PROCESSING_MESSAGES[state.tier]
    return (
      <div className={styles.page}>
        <div className={styles.processingContainer}>
          <p className={styles.processingText}>{message}</p>
        </div>
      </div>
    )
  }

  // Tier 1: show BlurredReveal with share gate
  if (profileTier === 1 && !profileUnlocked) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <BlurredReveal
            profile={profile}
            unlocked={false}
            onShareClick={handleShareUnlock}
          />
        </div>
      </div>
    )
  }

  // Profile is unlocked or Tier 2/3: show full profile
  const availableSections = SECTION_LABELS.filter(
    (s) => profile.narrative[s.key] !== undefined
  )

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <h2 className={styles.title}>{profile.title}</h2>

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

export default RevealPage

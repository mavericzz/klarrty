import { useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../hooks/useSession'
import { useReferral } from '../../hooks/useReferral'
import styles from './LandingPage.module.css'

function LandingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { startSession, isLoading } = useSession()
  const { referrerSessionId, handleReferralCode } = useReferral()

  useEffect(() => {
    const code = searchParams.get('r')
    if (code) {
      handleReferralCode(code).catch(() => {
        // Best-effort referral tracking
      })
    }
  }, [searchParams, handleReferralCode])

  const handleStart = useCallback(async () => {
    try {
      await startSession(referrerSessionId ?? undefined)
      navigate('/quiz')
    } catch {
      // If session creation fails, still navigate to quiz
      navigate('/quiz')
    }
  }, [startSession, referrerSessionId, navigate])

  if (isLoading) {
    return <div className={styles.page} />
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <p className={styles.wordmark}>KLARITY</p>

        <div className={styles.hero}>
          <h1 className={styles.headline}>Most people fail at Level 3.</h1>
          <p className={styles.subhead}>See how far you get.</p>
        </div>

        <p className={styles.tagline}>
          The only AI that tells you who you actually are — not who you think you are.
        </p>

        <button
          className={styles.cta}
          onClick={handleStart}
          type="button"
        >
          Start
        </button>

        <p className={styles.descriptor}>
          90 adaptive questions. 3 levels of depth. 1 confrontational truth.
        </p>

        <p className={styles.socialProof}>
          2,847 people discovered something uncomfortable today
        </p>
      </div>
    </div>
  )
}

export default LandingPage

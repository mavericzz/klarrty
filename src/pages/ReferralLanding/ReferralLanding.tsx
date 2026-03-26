import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useReferral } from '../../hooks/useReferral'
import styles from './ReferralLanding.module.css'

function ReferralLanding() {
  const navigate = useNavigate()
  const { code } = useParams<{ code: string }>()
  const { handleReferralCode } = useReferral()

  useEffect(() => {
    if (!code) {
      navigate('/')
      return
    }

    handleReferralCode(code)
      .then(() => {
        navigate(`/?r=${encodeURIComponent(code)}`)
      })
      .catch(() => {
        navigate('/')
      })
  }, [code, handleReferralCode, navigate])

  return (
    <div className={styles.page}>
      <p className={styles.text}>Redirecting...</p>
    </div>
  )
}

export default ReferralLanding

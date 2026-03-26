import { useState, useCallback } from 'react'
import {
  createReferralLink,
  getReferralByCode,
  incrementReferralClicks,
} from '../services/supabase'

interface UseReferralReturn {
  readonly referrerSessionId: string | null
  readonly isCreatingLink: boolean
  readonly createShareLink: (sessionId: string) => Promise<string>
  readonly handleReferralCode: (code: string) => Promise<string | undefined>
  readonly shareProfile: (sessionId: string) => Promise<void>
}

function buildShareUrl(code: string): string {
  return `${window.location.origin}/r/${code}`
}

export function useReferral(): UseReferralReturn {
  const [referrerSessionId, setReferrerSessionId] = useState<string | null>(null)
  const [isCreatingLink, setIsCreatingLink] = useState(false)

  const createShareLink = useCallback(async (sessionId: string): Promise<string> => {
    setIsCreatingLink(true)
    try {
      const code = await createReferralLink(sessionId)
      return buildShareUrl(code)
    } finally {
      setIsCreatingLink(false)
    }
  }, [])

  const handleReferralCode = useCallback(async (code: string): Promise<string | undefined> => {
    // Increment clicks (fire-and-forget)
    incrementReferralClicks(code).catch(() => {
      // Best-effort click tracking
    })

    const referral = await getReferralByCode(code)
    if (!referral) return undefined

    setReferrerSessionId(referral.session_id)
    return referral.session_id
  }, [])

  const shareProfile = useCallback(async (sessionId: string): Promise<void> => {
    const url = await createShareLink(sessionId)

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Klarity Profile',
          text: 'Discover your cognitive archetype',
          url,
        })
        return
      } catch (error: unknown) {
        // User cancelled share or share API failed — fall through to clipboard
        if (error instanceof Error && error.name === 'AbortError') {
          return
        }
      }
    }

    await navigator.clipboard.writeText(url)
  }, [createShareLink])

  return {
    referrerSessionId,
    isCreatingLink,
    createShareLink,
    handleReferralCode,
    shareProfile,
  }
}

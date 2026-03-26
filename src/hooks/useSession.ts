import { useState, useEffect, useCallback } from 'react'
import type { Answer, Profile, Tier, TraitVector } from '../engines/types'
import {
  createSession as createSupabaseSession,
  getSession,
  saveProfile,
  getLatestProfile,
  unlockProfile as supabaseUnlockProfile,
} from '../services/supabase'
import { fetchProfile } from '../services/api'

const SESSION_STORAGE_KEY = 'klarrty_session_id'

interface UseSessionReturn {
  readonly sessionId: string | null
  readonly profile: Profile | null
  readonly profileTier: Tier
  readonly profileUnlocked: boolean
  readonly isLoading: boolean
  readonly startSession: (referrerId?: string) => Promise<void>
  readonly generateAndSaveProfile: (
    answers: readonly Answer[],
    traitVector: TraitVector,
    tier: Tier,
    existingProfile?: Profile,
  ) => Promise<Profile>
  readonly unlockProfile: () => Promise<void>
  readonly loadExistingSession: () => Promise<void>
}

function getStoredSessionId(): string | null {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY)
  } catch {
    return null
  }
}

function storeSessionId(id: string): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, id)
  } catch {
    // Storage unavailable — continue without persistence
  }
}

function clearStoredSessionId(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Storage unavailable — continue silently
  }
}

export function useSession(): UseSessionReturn {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileTier, setProfileTier] = useState<Tier>(1)
  const [profileUnlocked, setProfileUnlocked] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const loadExistingSession = useCallback(async () => {
    const storedId = getStoredSessionId()
    if (!storedId) {
      setIsLoading(false)
      return
    }

    try {
      const session = await getSession(storedId)
      if (!session) {
        clearStoredSessionId()
        setIsLoading(false)
        return
      }

      setSessionId(storedId)
      setProfileUnlocked(session.profile_unlocked)

      const latestProfile = await getLatestProfile(storedId)
      if (latestProfile) {
        setProfile(latestProfile.profile)
        setProfileTier(latestProfile.tier)
      }
    } catch {
      clearStoredSessionId()
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadExistingSession()
  }, [loadExistingSession])

  const startSession = useCallback(async (referrerId?: string) => {
    const id = await createSupabaseSession(referrerId)
    storeSessionId(id)
    setSessionId(id)
    setProfile(null)
    setProfileTier(1)
    setProfileUnlocked(false)
  }, [])

  const generateAndSaveProfile = useCallback(
    async (
      answers: readonly Answer[],
      traitVector: TraitVector,
      tier: Tier,
      existingProfile?: Profile,
    ): Promise<Profile> => {
      const generatedProfile = await fetchProfile(answers, traitVector, tier, existingProfile)

      if (sessionId) {
        saveProfile(sessionId, tier, generatedProfile).catch(() => {
          // Fire-and-forget: profile save is best-effort
        })
      }

      setProfile(generatedProfile)
      setProfileTier(tier)

      return generatedProfile
    },
    [sessionId],
  )

  const unlockProfile = useCallback(async () => {
    if (!sessionId) return

    await supabaseUnlockProfile(sessionId)
    setProfileUnlocked(true)
  }, [sessionId])

  return {
    sessionId,
    profile,
    profileTier,
    profileUnlocked,
    isLoading,
    startSession,
    generateAndSaveProfile,
    unlockProfile,
    loadExistingSession,
  }
}

import { createClient } from '@supabase/supabase-js'
import type { Profile, TraitVector, Answer, Tier } from '../engines/types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const SUPABASE_CONFIGURED = Boolean(supabaseUrl && supabaseAnonKey)

const supabase = SUPABASE_CONFIGURED
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null

interface SessionRow {
  id: string
  referrer_id: string | null
  started_at: string
  completed_at: string | null
  tier: number
  phase_reached: number
  trait_vector: TraitVector
  answers: Answer[]
  profile_unlocked: boolean
  tier_2_paid: boolean
  tier_3_paid: boolean
}

interface ReferralRow {
  id: string
  session_id: string
  code: string
  clicks: number
  conversions: number
  created_at: string
}

function generateReferralCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

function generateLocalId(): string {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export async function createSession(referrerId?: string): Promise<string> {
  if (!supabase) return generateLocalId()

  const { data, error } = await supabase
    .from('sessions')
    .insert({ referrer_id: referrerId ?? null })
    .select('id')
    .single()

  if (error) throw new Error(`Failed to create session: ${error.message}`)
  return data.id
}

export async function getSession(id: string): Promise<SessionRow | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return data as SessionRow
}

export async function updateSession(
  id: string,
  updates: {
    tier?: number
    phase_reached?: number
    trait_vector?: TraitVector
    answers?: readonly Answer[]
    completed_at?: string
    profile_unlocked?: boolean
  }
): Promise<void> {
  if (!supabase) return

  const { error } = await supabase
    .from('sessions')
    .update(updates)
    .eq('id', id)

  if (error) throw new Error(`Failed to update session: ${error.message}`)
}

export async function createReferralLink(sessionId: string): Promise<string> {
  const code = generateReferralCode()
  if (!supabase) return code

  const { error } = await supabase
    .from('referral_links')
    .insert({ session_id: sessionId, code })

  if (error) throw new Error(`Failed to create referral link: ${error.message}`)
  return code
}

export async function getReferralByCode(code: string): Promise<ReferralRow | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('referral_links')
    .select('*')
    .eq('code', code)
    .single()

  if (error) return null
  return data as ReferralRow
}

export async function incrementReferralClicks(code: string): Promise<void> {
  if (!supabase) return

  const { error } = await supabase.rpc('increment_clicks', { link_code: code })
  if (error) {
    const link = await getReferralByCode(code)
    if (link) {
      await supabase
        .from('referral_links')
        .update({ clicks: link.clicks + 1 })
        .eq('code', code)
    }
  }
}

export async function incrementReferralConversions(code: string): Promise<void> {
  if (!supabase) return

  const { error } = await supabase.rpc('increment_conversions', { link_code: code })
  if (error) {
    const link = await getReferralByCode(code)
    if (link) {
      await supabase
        .from('referral_links')
        .update({ conversions: link.conversions + 1 })
        .eq('code', code)
    }
  }
}

export async function saveProfile(
  sessionId: string,
  tier: Tier,
  profile: Profile
): Promise<void> {
  if (!supabase) return

  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        session_id: sessionId,
        tier,
        title: profile.title,
        narrative: profile.narrative,
      },
      { onConflict: 'session_id,tier' }
    )

  if (error) throw new Error(`Failed to save profile: ${error.message}`)
}

export async function getProfile(sessionId: string, tier: Tier): Promise<Profile | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('title, narrative')
    .eq('session_id', sessionId)
    .eq('tier', tier)
    .single()

  if (error) return null
  return { title: data.title, narrative: data.narrative } as Profile
}

export async function getLatestProfile(sessionId: string): Promise<{ profile: Profile; tier: Tier } | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('title, narrative, tier')
    .eq('session_id', sessionId)
    .order('tier', { ascending: false })
    .limit(1)
    .single()

  if (error) return null
  return {
    profile: { title: data.title, narrative: data.narrative } as Profile,
    tier: data.tier as Tier,
  }
}

export async function unlockProfile(sessionId: string): Promise<void> {
  await updateSession(sessionId, { profile_unlocked: true })
}

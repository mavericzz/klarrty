export type TraitAxis = 'authenticity' | 'fear' | 'control' | 'awareness' | 'action'

export type TraitVector = Record<TraitAxis, number>

export type Phase = 'warmup' | 'crack' | 'mirror' | 'depths' | 'abyss' | 'tier_complete' | 'complete'

export type Tier = 1 | 2 | 3

export type QuestionPhase = 'warmup' | 'crack' | 'mirror' | 'depths' | 'abyss'

export interface QuestionOption {
  readonly text: string
  readonly traits: Partial<Readonly<Record<TraitAxis, number>>>
}

export interface Question {
  readonly id: string
  readonly phase: QuestionPhase
  readonly text: string
  readonly options: readonly QuestionOption[]
  readonly conditions?: readonly QuestionCondition[]
}

export interface QuestionCondition {
  readonly questionId: string
  readonly answerIndex: number
}

export interface Answer {
  readonly questionId: string
  readonly answerIndex: number
  readonly answerText: string
  readonly phase: QuestionPhase
  readonly timestamp: number
}

export interface SessionState {
  readonly currentIndex: number
  readonly tier: Tier
  readonly phase: Phase
  readonly answers: readonly Answer[]
  readonly traitVector: Readonly<TraitVector>
  readonly crackQuestions: readonly Question[] | null
  readonly depthsQuestions: readonly Question[] | null
  readonly abyssQuestions: readonly Question[] | null
  readonly profileUnlocked: boolean
}

export interface ProfileNarrative {
  readonly core: string
  readonly drives: string
  readonly blind_spots: string
  readonly the_gap: string
  readonly relationship?: string
  readonly career?: string
  readonly mask?: string
  readonly shadow?: string
  readonly running_from?: string
  readonly truth?: string
}

export interface Profile {
  readonly title: string
  readonly narrative: ProfileNarrative
}

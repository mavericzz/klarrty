import type {
  Answer,
  Phase,
  Question,
  QuestionPhase,
  SessionState,
} from './types'
import { applyTraitDelta, normalizeVector } from './TraitVectorEngine'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TIER_1_WARMUP_END = 10
const TIER_1_CRACK_END = 20
const TIER_1_MIRROR_END = 30
const TIER_2_DEPTHS_END = 60
const TIER_3_ABYSS_END = 90

// ---------------------------------------------------------------------------
// Session creation
// ---------------------------------------------------------------------------

export function createSession(): SessionState {
  return {
    currentIndex: 0,
    tier: 1,
    phase: 'warmup',
    answers: [],
    traitVector: { authenticity: 0, fear: 0, control: 0, awareness: 0, action: 0 },
    crackQuestions: null,
    depthsQuestions: null,
    abyssQuestions: null,
    profileUnlocked: false,
  }
}

// ---------------------------------------------------------------------------
// Phase resolution
// ---------------------------------------------------------------------------

export function getPhaseForIndex(index: number): Phase {
  if (index < TIER_1_WARMUP_END) return 'warmup'
  if (index < TIER_1_CRACK_END) return 'crack'
  if (index < TIER_1_MIRROR_END) return 'mirror'
  if (index < TIER_2_DEPTHS_END) return 'depths'
  if (index < TIER_3_ABYSS_END) return 'abyss'
  return 'complete'
}

// ---------------------------------------------------------------------------
// Phase resolution after submitting an answer
// ---------------------------------------------------------------------------

function resolveNextPhase(currentTier: SessionState['tier'], nextIndex: number): Phase {
  // Tier 1 ends at index 30
  if (currentTier === 1 && nextIndex === TIER_1_MIRROR_END) return 'tier_complete'
  // Tier 2 ends at index 60
  if (currentTier === 2 && nextIndex === TIER_2_DEPTHS_END) return 'tier_complete'
  // Tier 3 ends at index 90
  if (currentTier === 3 && nextIndex >= TIER_3_ABYSS_END) return 'complete'

  return getPhaseForIndex(nextIndex)
}

// ---------------------------------------------------------------------------
// Current question lookup
// ---------------------------------------------------------------------------

export function getCurrentQuestion(
  state: SessionState,
  warmupBank: readonly Question[],
  mirrorBank: readonly Question[],
): Question | null {
  const { currentIndex, phase } = state

  if (phase === 'complete' || phase === 'tier_complete') {
    return null
  }

  switch (phase) {
    case 'warmup':
      return warmupBank[currentIndex] ?? null

    case 'crack': {
      if (!state.crackQuestions) return null
      const offset = currentIndex - TIER_1_WARMUP_END
      return state.crackQuestions[offset] ?? null
    }

    case 'mirror': {
      const offset = currentIndex - TIER_1_CRACK_END
      return mirrorBank[offset] ?? null
    }

    case 'depths': {
      if (!state.depthsQuestions) return null
      const offset = currentIndex - TIER_1_MIRROR_END
      return state.depthsQuestions[offset] ?? null
    }

    case 'abyss': {
      if (!state.abyssQuestions) return null
      const offset = currentIndex - TIER_2_DEPTHS_END
      return state.abyssQuestions[offset] ?? null
    }

    default:
      return null
  }
}

// ---------------------------------------------------------------------------
// Submit answer
// ---------------------------------------------------------------------------

export function submitAnswer(
  state: SessionState,
  answerIndex: number,
  warmupBank: readonly Question[],
  mirrorBank: readonly Question[],
): SessionState {
  const question = getCurrentQuestion(state, warmupBank, mirrorBank)
  if (!question) {
    return state
  }

  const option = question.options[answerIndex]
  if (!option) {
    return state
  }

  const answer: Answer = {
    questionId: question.id,
    answerIndex,
    answerText: option.text,
    phase: state.phase as QuestionPhase,
    timestamp: Date.now(),
  }

  const nextIndex = state.currentIndex + 1
  const nextPhase = resolveNextPhase(state.tier, nextIndex)
  const updatedVector = normalizeVector(applyTraitDelta(state.traitVector, option.traits))

  return {
    ...state,
    currentIndex: nextIndex,
    phase: nextPhase,
    answers: [...state.answers, answer],
    traitVector: updatedVector,
  }
}

// ---------------------------------------------------------------------------
// AI question management
// ---------------------------------------------------------------------------

export function needsAIQuestions(state: SessionState): boolean {
  const { phase } = state

  if (phase === 'crack' && state.crackQuestions === null) return true
  if (phase === 'depths' && state.depthsQuestions === null) return true
  if (phase === 'abyss' && state.abyssQuestions === null) return true

  return false
}

export function injectAIQuestions(
  state: SessionState,
  questions: readonly Question[],
  phase: 'crack' | 'depths' | 'abyss',
): SessionState {
  const slotKey = {
    crack: 'crackQuestions',
    depths: 'depthsQuestions',
    abyss: 'abyssQuestions',
  } as const

  return {
    ...state,
    [slotKey[phase]]: questions,
  }
}

// ---------------------------------------------------------------------------
// Tier advancement
// ---------------------------------------------------------------------------

export function advanceTier(state: SessionState): SessionState {
  if (state.phase !== 'tier_complete') {
    throw new Error(`Cannot advance tier: current phase is "${state.phase}", expected "tier_complete"`)
  }

  const nextTier = (state.tier + 1) as SessionState['tier']

  // After tier_complete, the next active phase is the one for the current index
  // but getPhaseForIndex at boundary returns tier_complete, so we resolve the active phase
  const activePhase: Phase = nextTier === 2 ? 'depths' : 'abyss'

  return {
    ...state,
    tier: nextTier,
    phase: activePhase,
  }
}

// ---------------------------------------------------------------------------
// Template resolution
// ---------------------------------------------------------------------------

export function resolveTemplateRefs(
  text: string,
  answers: readonly Answer[],
): string {
  return text.replace(/\{(\w+)_answer\}/g, (match, questionId: string) => {
    const answer = answers.find((a) => a.questionId === questionId)
    return answer ? answer.answerText : match
  })
}

// ---------------------------------------------------------------------------
// Status helpers
// ---------------------------------------------------------------------------

export function isTierComplete(state: SessionState): boolean {
  return state.phase === 'tier_complete'
}

export function isQuizComplete(state: SessionState): boolean {
  return state.phase === 'complete'
}

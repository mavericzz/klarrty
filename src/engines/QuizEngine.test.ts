import { describe, it, expect } from 'vitest'
import {
  createSession,
  getPhaseForIndex,
  submitAnswer,
  needsAIQuestions,
  injectAIQuestions,
  advanceTier,
  resolveTemplateRefs,
  getCurrentQuestion,
  isTierComplete,
  isQuizComplete,
} from './QuizEngine'
import type { Question, SessionState, Answer } from './types'

// ---------------------------------------------------------------------------
// Minimal test fixtures
// ---------------------------------------------------------------------------

function makeQuestion(id: string, phase: Question['phase']): Question {
  return {
    id,
    phase,
    text: `Question ${id}`,
    options: [
      { text: 'Option A', traits: { authenticity: 0.1 } },
      { text: 'Option B', traits: { fear: 0.1 } },
    ],
  }
}

const warmupBank: readonly Question[] = Array.from({ length: 10 }, (_, i) =>
  makeQuestion(`w${i}`, 'warmup'),
)

const mirrorBank: readonly Question[] = Array.from({ length: 10 }, (_, i) =>
  makeQuestion(`m${i}`, 'mirror'),
)

const crackQuestions: readonly Question[] = Array.from({ length: 10 }, (_, i) =>
  makeQuestion(`c${i}`, 'crack'),
)

const depthsQuestions: readonly Question[] = Array.from({ length: 30 }, (_, i) =>
  makeQuestion(`d${i}`, 'depths'),
)

const abyssQuestions: readonly Question[] = Array.from({ length: 30 }, (_, i) =>
  makeQuestion(`a${i}`, 'abyss'),
)

// ---------------------------------------------------------------------------
// Helper: build a state at a specific index with the right answers populated
// ---------------------------------------------------------------------------

function buildStateAtIndex(
  index: number,
  overrides: Partial<SessionState> = {},
): SessionState {
  const answers: Answer[] = Array.from({ length: index }, (_, i) => ({
    questionId: `q${i}`,
    answerIndex: 0,
    answerText: `Answer ${i}`,
    phase: getPhaseForIndex(i) as Answer['phase'],
    timestamp: Date.now(),
  }))

  const tier = index < 30 ? 1 : index < 60 ? 2 : 3
  const phase = getPhaseForIndex(index)

  return {
    currentIndex: index,
    tier: tier as SessionState['tier'],
    phase,
    answers,
    traitVector: { authenticity: 0, fear: 0, control: 0, awareness: 0, action: 0 },
    crackQuestions: null,
    depthsQuestions: null,
    abyssQuestions: null,
    profileUnlocked: false,
    ...overrides,
  }
}

// ===========================================================================
// Tests
// ===========================================================================

describe('QuizEngine', () => {
  // -------------------------------------------------------------------------
  // createSession
  // -------------------------------------------------------------------------
  describe('createSession', () => {
    it('returns initial state: index 0, tier 1, phase warmup, empty answers, zero vector', () => {
      const session = createSession()

      expect(session.currentIndex).toBe(0)
      expect(session.tier).toBe(1)
      expect(session.phase).toBe('warmup')
      expect(session.answers).toEqual([])
      expect(session.traitVector).toEqual({
        authenticity: 0,
        fear: 0,
        control: 0,
        awareness: 0,
        action: 0,
      })
      expect(session.crackQuestions).toBeNull()
      expect(session.depthsQuestions).toBeNull()
      expect(session.abyssQuestions).toBeNull()
      expect(session.profileUnlocked).toBe(false)
    })
  })

  // -------------------------------------------------------------------------
  // getPhaseForIndex
  // -------------------------------------------------------------------------
  describe('getPhaseForIndex', () => {
    it('returns warmup for index 0', () => {
      expect(getPhaseForIndex(0)).toBe('warmup')
    })

    it('returns crack for index 10', () => {
      expect(getPhaseForIndex(10)).toBe('crack')
    })

    it('returns mirror for index 20', () => {
      expect(getPhaseForIndex(20)).toBe('mirror')
    })

    it('returns depths for index 30', () => {
      expect(getPhaseForIndex(30)).toBe('depths')
    })

    it('returns abyss for index 60', () => {
      expect(getPhaseForIndex(60)).toBe('abyss')
    })
  })

  // -------------------------------------------------------------------------
  // submitAnswer — basic
  // -------------------------------------------------------------------------
  describe('submitAnswer', () => {
    it('returns new state with answer appended and index incremented, original unchanged', () => {
      const state = buildStateAtIndex(0)
      const original = { ...state, answers: [...state.answers] }

      const next = submitAnswer(state, 0, warmupBank, mirrorBank)

      // New state has incremented index and one answer
      expect(next.currentIndex).toBe(1)
      expect(next.answers).toHaveLength(1)
      expect(next.answers[0].questionId).toBe('w0')
      expect(next.answers[0].answerIndex).toBe(0)
      expect(next.answers[0].answerText).toBe('Option A')

      // Original is untouched (immutability)
      expect(state.currentIndex).toBe(original.currentIndex)
      expect(state.answers).toEqual(original.answers)
    })

    // -----------------------------------------------------------------------
    // Phase transitions within Tier 1
    // -----------------------------------------------------------------------
    it('at index 9 transitions to crack phase', () => {
      const state = buildStateAtIndex(9, { crackQuestions: crackQuestions })
      const next = submitAnswer(state, 0, warmupBank, mirrorBank)

      expect(next.currentIndex).toBe(10)
      expect(next.phase).toBe('crack')
    })

    it('at index 19 transitions to mirror phase', () => {
      const state = buildStateAtIndex(19, { crackQuestions: crackQuestions })
      const next = submitAnswer(state, 0, warmupBank, mirrorBank)

      expect(next.currentIndex).toBe(20)
      expect(next.phase).toBe('mirror')
    })

    it('at index 29 transitions to tier_complete', () => {
      const state = buildStateAtIndex(29)
      const next = submitAnswer(state, 0, warmupBank, mirrorBank)

      expect(next.currentIndex).toBe(30)
      expect(next.phase).toBe('tier_complete')
    })

    // -----------------------------------------------------------------------
    // Tier 2 → tier_complete
    // -----------------------------------------------------------------------
    it('at index 59 (tier 2) transitions to tier_complete', () => {
      const state = buildStateAtIndex(59, {
        tier: 2,
        depthsQuestions: depthsQuestions,
      })
      const next = submitAnswer(state, 0, warmupBank, mirrorBank)

      expect(next.currentIndex).toBe(60)
      expect(next.phase).toBe('tier_complete')
    })

    // -----------------------------------------------------------------------
    // Tier 3 → complete
    // -----------------------------------------------------------------------
    it('at index 89 (tier 3) transitions to complete', () => {
      const state = buildStateAtIndex(89, {
        tier: 3,
        abyssQuestions: abyssQuestions,
      })
      const next = submitAnswer(state, 0, warmupBank, mirrorBank)

      expect(next.currentIndex).toBe(90)
      expect(next.phase).toBe('complete')
    })
  })

  // -------------------------------------------------------------------------
  // needsAIQuestions
  // -------------------------------------------------------------------------
  describe('needsAIQuestions', () => {
    it('returns true at index 10 when crackQuestions is null', () => {
      const state = buildStateAtIndex(10, { crackQuestions: null })
      expect(needsAIQuestions(state)).toBe(true)
    })

    it('returns true at index 30 when depthsQuestions is null', () => {
      const state = buildStateAtIndex(30, {
        tier: 2,
        depthsQuestions: null,
      })
      expect(needsAIQuestions(state)).toBe(true)
    })

    it('returns true at index 60 when abyssQuestions is null', () => {
      const state = buildStateAtIndex(60, {
        tier: 3,
        abyssQuestions: null,
      })
      expect(needsAIQuestions(state)).toBe(true)
    })

    it('returns false when questions are already loaded', () => {
      const state = buildStateAtIndex(10, { crackQuestions: crackQuestions })
      expect(needsAIQuestions(state)).toBe(false)
    })
  })

  // -------------------------------------------------------------------------
  // injectAIQuestions
  // -------------------------------------------------------------------------
  describe('injectAIQuestions', () => {
    it('sets the correct question slot immutably', () => {
      const state = buildStateAtIndex(10)
      const injected = injectAIQuestions(state, crackQuestions, 'crack')

      // New state has questions
      expect(injected.crackQuestions).toEqual(crackQuestions)
      // Original unchanged
      expect(state.crackQuestions).toBeNull()

      // Other slots untouched
      expect(injected.depthsQuestions).toBeNull()
      expect(injected.abyssQuestions).toBeNull()
    })

    it('sets depths questions correctly', () => {
      const state = buildStateAtIndex(30, { tier: 2 })
      const injected = injectAIQuestions(state, depthsQuestions, 'depths')

      expect(injected.depthsQuestions).toEqual(depthsQuestions)
      expect(state.depthsQuestions).toBeNull()
    })

    it('sets abyss questions correctly', () => {
      const state = buildStateAtIndex(60, { tier: 3 })
      const injected = injectAIQuestions(state, abyssQuestions, 'abyss')

      expect(injected.abyssQuestions).toEqual(abyssQuestions)
      expect(state.abyssQuestions).toBeNull()
    })
  })

  // -------------------------------------------------------------------------
  // advanceTier
  // -------------------------------------------------------------------------
  describe('advanceTier', () => {
    it('transitions from tier 1 tier_complete to tier 2', () => {
      const state = buildStateAtIndex(30, { phase: 'tier_complete', tier: 1 })
      const next = advanceTier(state)

      expect(next.tier).toBe(2)
      expect(next.phase).toBe('depths')
      // Original unchanged
      expect(state.tier).toBe(1)
      expect(state.phase).toBe('tier_complete')
    })

    it('transitions from tier 2 tier_complete to tier 3', () => {
      const state = buildStateAtIndex(60, { phase: 'tier_complete', tier: 2 })
      const next = advanceTier(state)

      expect(next.tier).toBe(3)
      expect(next.phase).toBe('abyss')
      expect(state.tier).toBe(2)
    })

    it('throws if called when not in tier_complete phase', () => {
      const state = buildStateAtIndex(5)
      expect(() => advanceTier(state)).toThrow()
    })
  })

  // -------------------------------------------------------------------------
  // resolveTemplateRefs
  // -------------------------------------------------------------------------
  describe('resolveTemplateRefs', () => {
    it('replaces {q0_answer} with the actual answer text', () => {
      const answers: readonly Answer[] = [
        {
          questionId: 'q0',
          answerIndex: 0,
          answerText: 'Being authentic',
          phase: 'warmup',
          timestamp: Date.now(),
        },
      ]

      const result = resolveTemplateRefs('You said: {q0_answer}', answers)
      expect(result).toBe('You said: Being authentic')
    })

    it('replaces multiple refs in the same string', () => {
      const answers: readonly Answer[] = [
        { questionId: 'q0', answerIndex: 0, answerText: 'Alpha', phase: 'warmup', timestamp: 1 },
        { questionId: 'q1', answerIndex: 1, answerText: 'Beta', phase: 'warmup', timestamp: 2 },
      ]

      const result = resolveTemplateRefs('{q0_answer} and {q1_answer}', answers)
      expect(result).toBe('Alpha and Beta')
    })

    it('leaves unmatched refs unchanged', () => {
      const result = resolveTemplateRefs('No ref: {q99_answer}', [])
      expect(result).toBe('No ref: {q99_answer}')
    })
  })

  // -------------------------------------------------------------------------
  // getCurrentQuestion
  // -------------------------------------------------------------------------
  describe('getCurrentQuestion', () => {
    it('returns warmup question for index 0', () => {
      const state = buildStateAtIndex(0)
      const q = getCurrentQuestion(state, warmupBank, mirrorBank)
      expect(q).toBeDefined()
      expect(q?.id).toBe('w0')
    })

    it('returns crack question when crack questions are injected', () => {
      const state = buildStateAtIndex(10, { crackQuestions })
      const q = getCurrentQuestion(state, warmupBank, mirrorBank)
      expect(q?.id).toBe('c0')
    })

    it('returns mirror question for index 20', () => {
      const state = buildStateAtIndex(20)
      const q = getCurrentQuestion(state, warmupBank, mirrorBank)
      expect(q?.id).toBe('m0')
    })

    it('returns null when AI questions not yet loaded', () => {
      const state = buildStateAtIndex(10, { crackQuestions: null })
      const q = getCurrentQuestion(state, warmupBank, mirrorBank)
      expect(q).toBeNull()
    })

    it('returns null when quiz is complete', () => {
      const state = buildStateAtIndex(90, { phase: 'complete', tier: 3 })
      const q = getCurrentQuestion(state, warmupBank, mirrorBank)
      expect(q).toBeNull()
    })
  })

  // -------------------------------------------------------------------------
  // isTierComplete / isQuizComplete
  // -------------------------------------------------------------------------
  describe('isTierComplete', () => {
    it('returns true when phase is tier_complete', () => {
      const state = buildStateAtIndex(30, { phase: 'tier_complete' })
      expect(isTierComplete(state)).toBe(true)
    })

    it('returns false during active phase', () => {
      const state = buildStateAtIndex(5)
      expect(isTierComplete(state)).toBe(false)
    })
  })

  describe('isQuizComplete', () => {
    it('returns true when phase is complete', () => {
      const state = buildStateAtIndex(90, { phase: 'complete', tier: 3 })
      expect(isQuizComplete(state)).toBe(true)
    })

    it('returns false during active phase', () => {
      const state = buildStateAtIndex(50, { tier: 2 })
      expect(isQuizComplete(state)).toBe(false)
    })
  })
})

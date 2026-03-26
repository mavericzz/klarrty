import { useState, useCallback, useMemo } from 'react'
import type { SessionState, Phase, Tier, Question, QuestionPhase } from '../engines/types'
import {
  createSession,
  getCurrentQuestion,
  submitAnswer as engineSubmitAnswer,
  needsAIQuestions,
  injectAIQuestions,
  advanceTier,
  resolveTemplateRefs,
  isTierComplete as checkTierComplete,
  isQuizComplete,
} from '../engines/QuizEngine'
import { warmupQuestions, mirrorQuestions } from '../engines/questions'
import { fetchAIQuestions } from '../services/api'
import { updateSession } from '../services/supabase'

const TIER_TOTAL_QUESTIONS: Record<Tier, number> = {
  1: 30,
  2: 60,
  3: 90,
}

interface UseQuizEngineOptions {
  readonly sessionId: string | null
}

interface UseQuizEngineReturn {
  readonly state: SessionState
  readonly currentQuestion: Question | null
  readonly phase: Phase
  readonly tier: Tier
  readonly progress: number
  readonly totalQuestions: number
  readonly isLoadingAI: boolean
  readonly isTierComplete: boolean
  readonly isComplete: boolean
  readonly submitAnswer: (answerIndex: number) => void
  readonly startNextTier: () => void
  readonly initializeQuiz: () => void
}

function resolveCurrentQuestion(
  state: SessionState,
): Question | null {
  const raw = getCurrentQuestion(state, warmupQuestions, mirrorQuestions)
  if (!raw) return null

  return {
    ...raw,
    text: resolveTemplateRefs(raw.text, state.answers),
    options: raw.options.map((opt) => ({
      ...opt,
      text: resolveTemplateRefs(opt.text, state.answers),
    })),
  }
}

function persistSession(sessionId: string | null, state: SessionState): void {
  if (!sessionId) return

  updateSession(sessionId, {
    tier: state.tier,
    phase_reached: state.currentIndex,
    trait_vector: state.traitVector,
    answers: state.answers,
    profile_unlocked: state.profileUnlocked,
  }).catch(() => {
    // Fire-and-forget: Supabase persistence is best-effort
  })
}

async function loadAIQuestions(
  state: SessionState,
  phase: 'crack' | 'depths' | 'abyss',
): Promise<readonly Question[]> {
  return fetchAIQuestions(
    state.answers,
    state.traitVector,
    state.tier,
    phase as QuestionPhase,
  )
}

export function useQuizEngine({ sessionId }: UseQuizEngineOptions): UseQuizEngineReturn {
  const [state, setState] = useState<SessionState>(createSession)
  const [isLoadingAI, setIsLoadingAI] = useState(false)

  const currentQuestion = useMemo(
    () => resolveCurrentQuestion(state),
    [state],
  )

  const isTierComplete = checkTierComplete(state)
  const isComplete = isQuizComplete(state)

  const triggerAIFetch = useCallback(
    async (currentState: SessionState): Promise<SessionState> => {
      if (!needsAIQuestions(currentState)) return currentState

      const phase = currentState.phase as 'crack' | 'depths' | 'abyss'
      setIsLoadingAI(true)

      try {
        const questions = await loadAIQuestions(currentState, phase)
        const updated = injectAIQuestions(currentState, questions, phase)
        setState(updated)
        return updated
      } finally {
        setIsLoadingAI(false)
      }
    },
    [],
  )

  const submitAnswer = useCallback(
    (answerIndex: number) => {
      setState((prev) => {
        const nextState = engineSubmitAnswer(prev, answerIndex, warmupQuestions, mirrorQuestions)

        // Persist after each answer (fire-and-forget)
        persistSession(sessionId, nextState)

        // Check if AI questions are needed after this transition
        if (needsAIQuestions(nextState)) {
          // Trigger async AI fetch outside setState
          Promise.resolve().then(() => triggerAIFetch(nextState))
        }

        return nextState
      })
    },
    [sessionId, triggerAIFetch],
  )

  const startNextTier = useCallback(() => {
    setState((prev) => {
      try {
        const advanced = advanceTier(prev)
        // Trigger AI fetch for the new tier
        Promise.resolve().then(() => triggerAIFetch(advanced))
        return advanced
      } catch {
        return prev
      }
    })
  }, [triggerAIFetch])

  const initializeQuiz = useCallback(() => {
    setState(createSession())
  }, [])

  return {
    state,
    currentQuestion,
    phase: state.phase,
    tier: state.tier,
    progress: state.currentIndex,
    totalQuestions: TIER_TOTAL_QUESTIONS[state.tier],
    isLoadingAI,
    isTierComplete,
    isComplete,
    submitAnswer,
    startNextTier,
    initializeQuiz,
  }
}

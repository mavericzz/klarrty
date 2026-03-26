import type { Answer, Question, TraitAxis, TraitVector } from './types'

const TRAIT_AXES: readonly TraitAxis[] = [
  'authenticity',
  'fear',
  'control',
  'awareness',
  'action',
] as const

export function createInitialVector(): TraitVector {
  return {
    authenticity: 0,
    fear: 0,
    control: 0,
    awareness: 0,
    action: 0,
  }
}

export function applyTraitDelta(
  current: Readonly<TraitVector>,
  delta: Partial<Readonly<Record<TraitAxis, number>>>,
): TraitVector {
  const result = { ...current }

  for (const axis of TRAIT_AXES) {
    const deltaValue = delta[axis]
    if (deltaValue !== undefined) {
      result[axis] = current[axis] + deltaValue
    }
  }

  return result
}

export function normalizeVector(vector: Readonly<TraitVector>): TraitVector {
  const result = { ...vector }

  for (const axis of TRAIT_AXES) {
    result[axis] = Math.max(-1.0, Math.min(1.0, vector[axis]))
  }

  return result
}

export function computeTraitFromAnswers(
  answers: readonly Answer[],
  questions: readonly Question[],
): TraitVector {
  const questionMap = new Map(questions.map((q) => [q.id, q]))

  return normalizeVector(
    answers.reduce<TraitVector>((vector, answer) => {
      const question = questionMap.get(answer.questionId)
      if (!question) {
        return vector
      }

      const option = question.options[answer.answerIndex]
      if (!option) {
        return vector
      }

      return applyTraitDelta(vector, option.traits)
    }, createInitialVector()),
  )
}

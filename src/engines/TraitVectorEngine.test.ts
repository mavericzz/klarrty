import { describe, it, expect } from 'vitest'
import {
  createInitialVector,
  applyTraitDelta,
  normalizeVector,
  computeTraitFromAnswers,
} from './TraitVectorEngine'
import type { Answer, Question, TraitVector } from './types'

describe('TraitVectorEngine', () => {
  describe('createInitialVector', () => {
    it('returns a vector with all axes set to zero', () => {
      const vector = createInitialVector()

      expect(vector).toEqual({
        authenticity: 0,
        fear: 0,
        control: 0,
        awareness: 0,
        action: 0,
      })
    })
  })

  describe('applyTraitDelta', () => {
    it('applies deltas to the correct axes', () => {
      const base = createInitialVector()
      const result = applyTraitDelta(base, { authenticity: 0.3, fear: -0.1 })

      expect(result.authenticity).toBeCloseTo(0.3)
      expect(result.fear).toBeCloseTo(-0.1)
    })

    it('does NOT mutate the original vector (immutability)', () => {
      const base = createInitialVector()
      const result = applyTraitDelta(base, { authenticity: 0.5 })

      expect(base.authenticity).toBe(0)
      expect(result.authenticity).toBeCloseTo(0.5)
      expect(result).not.toBe(base)
    })

    it('leaves other axes unchanged when applying partial deltas', () => {
      const base: TraitVector = {
        authenticity: 0.2,
        fear: 0.3,
        control: 0.4,
        awareness: 0.5,
        action: 0.6,
      }
      const result = applyTraitDelta(base, { authenticity: 0.1 })

      expect(result.authenticity).toBeCloseTo(0.3)
      expect(result.fear).toBeCloseTo(0.3)
      expect(result.control).toBeCloseTo(0.4)
      expect(result.awareness).toBeCloseTo(0.5)
      expect(result.action).toBeCloseTo(0.6)
    })
  })

  describe('normalizeVector', () => {
    it('clamps values above 1.0 to 1.0', () => {
      const vector: TraitVector = {
        authenticity: 1.5,
        fear: 2.0,
        control: 0.5,
        awareness: 0,
        action: 0,
      }
      const result = normalizeVector(vector)

      expect(result.authenticity).toBe(1.0)
      expect(result.fear).toBe(1.0)
    })

    it('clamps values below -1.0 to -1.0', () => {
      const vector: TraitVector = {
        authenticity: -1.5,
        fear: -3.0,
        control: 0,
        awareness: 0,
        action: 0,
      }
      const result = normalizeVector(vector)

      expect(result.authenticity).toBe(-1.0)
      expect(result.fear).toBe(-1.0)
    })

    it('leaves values within [-1.0, 1.0] unchanged', () => {
      const vector: TraitVector = {
        authenticity: 0.5,
        fear: -0.3,
        control: 0,
        awareness: 1.0,
        action: -1.0,
      }
      const result = normalizeVector(vector)

      expect(result).toEqual(vector)
      expect(result).not.toBe(vector)
    })
  })

  describe('computeTraitFromAnswers', () => {
    it('computes cumulative vector across multiple answers', () => {
      const questions: Question[] = [
        {
          id: 'q1',
          phase: 'warmup',
          text: 'Question 1',
          options: [
            { text: 'Option A', traits: { authenticity: 0.3, fear: -0.1 } },
            { text: 'Option B', traits: { authenticity: -0.2, control: 0.4 } },
          ],
        },
        {
          id: 'q2',
          phase: 'warmup',
          text: 'Question 2',
          options: [
            { text: 'Option A', traits: { awareness: 0.5 } },
            { text: 'Option B', traits: { action: 0.6, fear: 0.2 } },
          ],
        },
      ]

      const answers: Answer[] = [
        {
          questionId: 'q1',
          answerIndex: 0,
          answerText: 'Option A',
          phase: 'warmup',
          timestamp: 1000,
        },
        {
          questionId: 'q2',
          answerIndex: 1,
          answerText: 'Option B',
          phase: 'warmup',
          timestamp: 2000,
        },
      ]

      const result = computeTraitFromAnswers(answers, questions)

      // q1 option 0: authenticity +0.3, fear -0.1
      // q2 option 1: action +0.6, fear +0.2
      // cumulative: authenticity 0.3, fear 0.1, action 0.6, rest 0
      expect(result.authenticity).toBeCloseTo(0.3)
      expect(result.fear).toBeCloseTo(0.1)
      expect(result.action).toBeCloseTo(0.6)
      expect(result.control).toBeCloseTo(0)
      expect(result.awareness).toBeCloseTo(0)
    })
  })
})

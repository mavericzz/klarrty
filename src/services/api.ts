import type { Answer, TraitVector, Tier, Question, Profile, QuestionPhase } from '../engines/types'

const FALLBACK_CRACK_QUESTIONS: readonly Question[] = [
  { id: 'fc1', phase: 'crack', text: 'You said one thing but did another. Which version of you showed up?', options: [
    { text: 'The real me — actions speak louder', traits: { authenticity: 0.2 } },
    { text: 'The aspirational me — I meant what I said', traits: { authenticity: -0.1, fear: 0.1 } },
    { text: 'Both are real depending on the stakes', traits: { awareness: 0.2 } },
  ]},
  { id: 'fc2', phase: 'crack', text: 'When you help someone, what are you really doing?', options: [
    { text: 'Genuinely helping — no strings', traits: { authenticity: 0.2, fear: -0.1 } },
    { text: 'Building social credit', traits: { control: 0.2, authenticity: -0.2 } },
    { text: 'Avoiding the guilt of not helping', traits: { fear: 0.2, action: -0.1 } },
  ]},
  { id: 'fc3', phase: 'crack', text: 'What would happen if everyone saw your browser history — not the content, but the patterns?', options: [
    { text: 'They\'d see someone searching for answers', traits: { awareness: 0.1, fear: 0.1 } },
    { text: 'They\'d see someone avoiding something', traits: { fear: 0.2, action: -0.2 } },
    { text: 'They\'d see someone performing normalcy', traits: { authenticity: -0.2, control: 0.2 } },
  ]},
  { id: 'fc4', phase: 'crack', text: 'Think about the last compliment that made you uncomfortable. Why?', options: [
    { text: 'It felt undeserved', traits: { authenticity: 0.1, awareness: 0.1 } },
    { text: 'It saw something I hide', traits: { fear: 0.2, awareness: 0.2 } },
    { text: 'I didn\'t trust the motive', traits: { control: 0.2, fear: 0.1 } },
  ]},
  { id: 'fc5', phase: 'crack', text: 'You\'re alone with no obligations for a week. What happens by day 3?', options: [
    { text: 'I\'d be thriving — finally free', traits: { action: 0.2, control: -0.1 } },
    { text: 'I\'d be anxious without structure', traits: { control: 0.2, fear: 0.2 } },
    { text: 'I\'d fill the time to avoid sitting with myself', traits: { awareness: -0.2, action: -0.1 } },
  ]},
  { id: 'fc6', phase: 'crack', text: 'When you disagree with someone you care about, what do you protect first?', options: [
    { text: 'The truth', traits: { authenticity: 0.3, fear: -0.1 } },
    { text: 'The relationship', traits: { fear: 0.2, authenticity: -0.1 } },
    { text: 'My image of being reasonable', traits: { control: 0.2, authenticity: -0.2 } },
  ]},
  { id: 'fc7', phase: 'crack', text: 'What do you do with anger?', options: [
    { text: 'Express it directly', traits: { action: 0.2, authenticity: 0.2 } },
    { text: 'Rationalize it away', traits: { control: 0.2, awareness: -0.1 } },
    { text: 'Turn it inward', traits: { fear: 0.2, action: -0.2 } },
  ]},
  { id: 'fc8', phase: 'crack', text: 'If you could know one thing about how others see you, what would you choose?', options: [
    { text: 'Whether they trust me', traits: { authenticity: 0.2, fear: 0.1 } },
    { text: 'Whether they find me impressive', traits: { fear: 0.2, control: 0.1 } },
    { text: 'I wouldn\'t want to know', traits: { awareness: -0.2, fear: 0.2 } },
  ]},
  { id: 'fc9', phase: 'crack', text: 'What\'s the difference between who you are at home and who you are at work?', options: [
    { text: 'Almost none — I\'m consistent', traits: { authenticity: 0.3 } },
    { text: 'Work-me is a curated version', traits: { authenticity: -0.2, control: 0.2 } },
    { text: 'Home-me is the performance — work is where I\'m real', traits: { awareness: 0.2, authenticity: -0.1 } },
  ]},
  { id: 'fc10', phase: 'crack', text: 'Right now, reading these questions — what are you feeling?', options: [
    { text: 'Curious', traits: { awareness: 0.1, action: 0.1 } },
    { text: 'Exposed', traits: { awareness: 0.2, fear: 0.1 } },
    { text: 'Like I\'m gaming the answers', traits: { control: 0.2, authenticity: -0.2 } },
  ]},
]

export async function fetchAIQuestions(
  answers: readonly Answer[],
  traitVector: TraitVector,
  tier: Tier,
  phase: QuestionPhase
): Promise<readonly Question[]> {
  try {
    const response = await fetch('/.netlify/functions/generate-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers, traitVector, tier, phase }),
    })

    if (!response.ok) throw new Error(`API error: ${response.status}`)

    const data = await response.json()
    return data.questions as Question[]
  } catch {
    return FALLBACK_CRACK_QUESTIONS
  }
}

export async function fetchProfile(
  answers: readonly Answer[],
  traitVector: TraitVector,
  tier: Tier,
  existingProfile?: Profile
): Promise<Profile> {
  try {
    const response = await fetch('/.netlify/functions/generate-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers, traitVector, tier, existingProfile }),
    })

    if (!response.ok) throw new Error(`API error: ${response.status}`)

    return await response.json() as Profile
  } catch {
    return {
      title: 'The Unresolved',
      narrative: {
        core: 'We encountered an issue generating your full profile. But what we can tell you is this: the fact that you completed this journey says more about you than any AI analysis could.',
        drives: 'Your willingness to look inward, even when the system falters, suggests someone driven by genuine curiosity rather than surface-level validation.',
        blind_spots: 'Try again when the connection is stable — the full analysis will be worth the wait.',
        the_gap: 'Sometimes the gap between expectation and reality is the most revealing thing of all.',
      },
    }
  }
}

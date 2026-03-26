import type { Context } from '@netlify/functions'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const MODEL = 'google/gemini-2.0-flash-001'

function getSystemPrompt(phase: string, answerCount: number): string {
  const questionCount = phase === 'crack' ? 10 : 30

  const phaseDescriptions: Record<string, string> = {
    crack: `You are generating "The Crack" phase questions for a psychological self-discovery quiz. The user has answered ${answerCount} warmup questions. Based on their answers and trait scores, generate ${questionCount} follow-up questions that SURFACE CONTRADICTIONS in their responses. Each question should reference specific earlier answers by quoting them. Create cognitive dissonance. Make the user question their own self-narrative.`,
    depths: `You are generating "The Depths" phase questions. The user has completed 30 questions across warmup, crack, and mirror phases. Now go DEEPER. Generate ${questionCount} questions that probe their RELATIONSHIP PATTERNS, CAREER BLIND SPOTS, and THE MASKS THEY WEAR. Reference specific earlier answers. These questions should feel uncomfortably personal and accurate.`,
    abyss: `You are generating "The Abyss" phase questions. The user has completed 60 questions. This is the final, most confrontational phase. Generate ${questionCount} questions that confront their SHADOW SELF, what they are RUNNING FROM, and TRUTHS THEY ARE NOT READY FOR. These questions should feel like the system knows them better than they know themselves. Be unflinching but not cruel.`,
  }

  return `${phaseDescriptions[phase] || phaseDescriptions.crack}

OUTPUT FORMAT: Return a JSON object with a "questions" array. Each question has:
- "id": string (e.g., "${phase}1", "${phase}2", ...)
- "phase": "${phase}"
- "text": string (the question text, can reference earlier answers)
- "options": array of 3-4 options, each with:
  - "text": string (the option text)
  - "traits": object with trait deltas, keys from: authenticity, fear, control, awareness, action. Values between -0.3 and 0.3.

RULES:
- Questions must be psychologically compelling
- No obviously "right" or "wrong" answers
- Options should represent genuinely different psychological positions
- Reference specific things the user said in earlier answers
- Be sharp, specific, slightly confrontational
- Never use generic personality test language`
}

export default async function handler(req: Request, _context: Context) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  }

  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'API key not configured' }), { status: 500 })
  }

  try {
    const { answers, traitVector, phase } = await req.json()

    const answersContext = answers
      .map((a: { questionId: string; answerText: string }, i: number) => `Q${i + 1}: "${a.answerText}"`)
      .join('\n')

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://klarity.app',
        'X-Title': 'Klarity',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: getSystemPrompt(phase, answers.length) },
          {
            role: 'user',
            content: `Here are the user's answers so far:\n\n${answersContext}\n\nTrait vector: ${JSON.stringify(traitVector)}\n\nGenerate the questions now. Return ONLY valid JSON.`,
          },
        ],
        temperature: 0.8,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`OpenRouter error ${response.status}: ${errorText}`)
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content
    if (!content) throw new Error('No content in response')

    const parsed = JSON.parse(content)
    return new Response(JSON.stringify(parsed), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}

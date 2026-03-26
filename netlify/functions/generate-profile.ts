import type { Context } from '@netlify/functions'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const MODEL = 'google/gemini-2.0-flash-001'

function getSystemPrompt(tier: number): string {
  const tierPrompts: Record<number, string> = {
    1: `You are writing a confrontational, specific personality profile based on a 30-question psychological quiz.

Generate a JSON object with:
- "title": A sharp 2-4 word identity label (e.g., "The Calculated Feeler", "The Comfortable Liar", "The Strategic Surrenderer")
- "narrative": An object with exactly these keys:
  - "core": 2-3 sentences summarizing who this person really is (not who they think they are)
  - "drives": 2-3 sentences on what actually drives their decisions (fear vs desire axis)
  - "blind_spots": 2-3 sentences on what they can't see about themselves
  - "the_gap": 2-3 sentences on the gap between who they think they are and who they actually are

TONE: Sharp, specific, slightly uncomfortable. Never generic. Never use personality test cliches. Name something the person always suspected but couldn't articulate. The result should make them think "How did it know that?"`,

    2: `You are DEEPENING an existing personality profile based on 60 total quiz answers (30 new deeper questions).

You will receive the existing profile. UPDATE the existing 4 sections with richer, more specific language, AND ADD 3 new sections.

Generate a JSON object with:
- "title": Keep or refine the existing title (make it sharper if the deeper answers reveal more)
- "narrative": An object with these keys:
  - "core": UPDATED — deeper, more specific based on 60 answers
  - "drives": UPDATED — now you have more data on what drives them
  - "blind_spots": UPDATED — sharper, more specific
  - "the_gap": UPDATED — the gap should feel wider and more uncomfortable
  - "relationship": NEW — 2-3 sentences on their relationship patterns (how they connect, withdraw, control)
  - "career": NEW — 2-3 sentences on their career blind spot (what's actually holding them back)
  - "mask": NEW — 2-3 sentences on the version of themselves they perform for others

Be MORE confrontational than Tier 1. You have more data. Use it.`,

    3: `You are completing the FINAL, DEEPEST personality profile based on 90 total quiz answers.

You will receive the existing profile (7 sections). UPDATE all existing sections with the deepest insights, AND ADD 3 final sections.

Generate a JSON object with:
- "title": Final, definitive title
- "narrative": An object with these keys:
  - "core": FINAL version — the most accurate, unflinching summary
  - "drives": FINAL — no ambiguity left
  - "blind_spots": FINAL — the most uncomfortable truth
  - "the_gap": FINAL — fully exposed
  - "relationship": UPDATED with 90-answer depth
  - "career": UPDATED with 90-answer depth
  - "mask": UPDATED with 90-answer depth
  - "shadow": NEW — 2-3 sentences on the parts of themselves they refuse to acknowledge
  - "running_from": NEW — 2-3 sentences on the core fear underneath everything
  - "truth": NEW — 2-3 sentences on the one thing that would change everything if they accepted it

This is the FINAL LAYER. Be unflinching. Be specific. Be the mirror they can't look away from.`,
  }

  return tierPrompts[tier] || tierPrompts[1]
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
    const { answers, traitVector, tier, existingProfile } = await req.json()

    const answersContext = answers
      .map((a: { questionId: string; answerText: string }, i: number) => `Q${i + 1}: "${a.answerText}"`)
      .join('\n')

    const existingContext = existingProfile
      ? `\n\nExisting profile to update:\nTitle: "${existingProfile.title}"\n${Object.entries(existingProfile.narrative)
          .map(([key, value]) => `${key}: "${value}"`)
          .join('\n')}`
      : ''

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
          { role: 'system', content: getSystemPrompt(tier) },
          {
            role: 'user',
            content: `Here are ALL the user's quiz answers:\n\n${answersContext}\n\nFinal trait vector: ${JSON.stringify(traitVector)}${existingContext}\n\nGenerate the profile now. Return ONLY valid JSON.`,
          },
        ],
        temperature: 0.7,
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

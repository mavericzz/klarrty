import type { Question } from './types'

export const warmupQuestions: readonly Question[] = [
  // w1: Walking into a party where you know nobody
  {
    id: 'w1',
    phase: 'warmup',
    text: 'You walk into a party where you know absolutely nobody. What happens next?',
    options: [
      {
        text: 'I find someone standing alone and start a conversation — strangers are just people I haven\'t met yet.',
        traits: { authenticity: 0.2, action: 0.2 },
      },
      {
        text: 'I scan the room first, reading the social landscape before deciding where to place myself.',
        traits: { control: 0.2, awareness: 0.1 },
      },
      {
        text: 'I adopt a version of myself that fits — lighter, funnier, easier to digest.',
        traits: { authenticity: -0.2, fear: 0.1 },
      },
      {
        text: 'Honestly? I probably wouldn\'t have walked in. But if I did, I\'d find the dog or the bookshelf.',
        traits: { fear: 0.2, authenticity: 0.1 },
      },
    ],
  },

  // w2: Friend cancels plans for the third time
  {
    id: 'w2',
    phase: 'warmup',
    text: 'A close friend cancels plans on you for the third time in a row. What do you actually do?',
    options: [
      {
        text: 'I tell them it bothers me. Directly. Even if it makes things awkward.',
        traits: { authenticity: 0.2, action: 0.2 },
      },
      {
        text: 'I say it\'s fine but quietly start investing less in the friendship.',
        traits: { fear: 0.1, control: 0.2 },
      },
      {
        text: 'I check in — maybe something is going on with them that I\'m not seeing.',
        traits: { awareness: 0.2, action: 0.1 },
      },
      {
        text: 'I let it slide. Confrontation costs more than disappointment.',
        traits: { fear: 0.2, authenticity: -0.2 },
      },
    ],
  },

  // w3: Unexpectedly praised at work in front of everyone
  {
    id: 'w3',
    phase: 'warmup',
    text: 'Your boss unexpectedly praises your work in front of the entire team. How does it land?',
    options: [
      {
        text: 'It feels good, but I immediately wonder what they want from me next.',
        traits: { control: 0.2, fear: 0.1 },
      },
      {
        text: 'I deflect — credit the team, downplay my role. The spotlight feels like a target.',
        traits: { authenticity: -0.2, fear: 0.2 },
      },
      {
        text: 'I take it in. I worked hard, and recognition is allowed to feel good.',
        traits: { authenticity: 0.3, awareness: 0.1 },
      },
      {
        text: 'I notice the reactions of others more than my own feelings about it.',
        traits: { awareness: 0.3, control: 0.1 },
      },
    ],
  },

  // w4: Notice a flaw in someone's logic during group discussion
  {
    id: 'w4',
    phase: 'warmup',
    text: 'During a group discussion, you notice a clear flaw in someone\'s argument. Everyone else seems to agree with them.',
    options: [
      {
        text: 'I raise it. Politely, but clearly. Truth matters more than comfort.',
        traits: { authenticity: 0.2, control: 0.2 },
      },
      {
        text: 'I phrase it as a question — letting them discover the flaw themselves.',
        traits: { control: 0.2, awareness: 0.2 },
      },
      {
        text: 'I stay quiet. Being right isn\'t worth being the person who made someone look foolish.',
        traits: { fear: 0.2, authenticity: -0.1 },
      },
      {
        text: 'I bring it up later, privately. I don\'t need an audience for this.',
        traits: { awareness: 0.1, action: 0.1, authenticity: 0.1 },
      },
    ],
  },

  // w5: Saturday morning, nothing planned
  {
    id: 'w5',
    phase: 'warmup',
    text: 'Saturday morning. Nothing planned. No obligations. The whole day is yours. What happens?',
    options: [
      {
        text: 'I make a plan immediately. Unstructured time makes me restless.',
        traits: { control: 0.2, action: 0.2 },
      },
      {
        text: 'I let the day unfold. Some of my best moments come from having no agenda.',
        traits: { action: 0.1, authenticity: 0.2 },
      },
      {
        text: 'I feel a pang of guilt — like I should be doing something productive.',
        traits: { fear: 0.2, control: 0.1 },
      },
      {
        text: 'I use it to process. Journal, think, sit with whatever has been building up.',
        traits: { awareness: 0.3, authenticity: 0.1 },
      },
    ],
  },

  // w6: Someone you respect disagrees with your core belief
  {
    id: 'w6',
    phase: 'warmup',
    text: 'Someone you deeply respect tells you they fundamentally disagree with a belief you hold close. How do you respond?',
    options: [
      {
        text: 'I listen carefully and genuinely consider whether I might be wrong.',
        traits: { awareness: 0.2, authenticity: 0.2 },
      },
      {
        text: 'I defend my position. Respect doesn\'t mean I surrender what I believe.',
        traits: { authenticity: 0.2, control: 0.2 },
      },
      {
        text: 'I feel shaken but hide it. I\'ll process this alone later.',
        traits: { fear: 0.2, control: 0.1 },
      },
      {
        text: 'I ask what experience led them there. Beliefs come from somewhere.',
        traits: { awareness: 0.3, action: 0.1 },
      },
    ],
  },

  // w7: You made a mistake nobody noticed
  {
    id: 'w7',
    phase: 'warmup',
    text: 'You realize you made a meaningful mistake at work. Nobody has noticed. What do you do?',
    options: [
      {
        text: 'I fix it quietly. The outcome matters more than the confession.',
        traits: { control: 0.2, action: 0.2 },
      },
      {
        text: 'I flag it. Even if nobody noticed, I\'d know — and that\'s enough.',
        traits: { authenticity: 0.3, awareness: 0.1 },
      },
      {
        text: 'I sit with the discomfort for a while, overthinking whether to say something.',
        traits: { fear: 0.2, awareness: 0.1 },
      },
      {
        text: 'I weigh the impact. If it\'s small, I fix and move on. If it\'s big, I own it.',
        traits: { awareness: 0.2, control: 0.1, authenticity: 0.1 },
      },
    ],
  },

  // w8: A stranger is crying on public transport
  {
    id: 'w8',
    phase: 'warmup',
    text: 'You\'re on a bus and a stranger a few seats away is quietly crying. Nobody else seems to notice.',
    options: [
      {
        text: 'I go over. Even a small gesture — a tissue, a look — can mean everything.',
        traits: { action: 0.3, authenticity: 0.1 },
      },
      {
        text: 'I stay put but remain present. Sometimes people need space more than intervention.',
        traits: { awareness: 0.2, control: 0.1 },
      },
      {
        text: 'I want to help but freeze. What if I make it worse? What if they don\'t want to be seen?',
        traits: { fear: 0.3, awareness: 0.1 },
      },
      {
        text: 'I notice, feel something, but ultimately keep to myself. It\'s not my place.',
        traits: { control: 0.2, fear: 0.1 },
      },
    ],
  },

  // w9: Offered dream role but requires moving away from everyone
  {
    id: 'w9',
    phase: 'warmup',
    text: 'You\'re offered your dream role — but it means moving somewhere far from everyone you love. What wins?',
    options: [
      {
        text: 'I take it. This is what I\'ve been building toward. People who matter will understand.',
        traits: { action: 0.3, control: 0.1 },
      },
      {
        text: 'I turn it down. No career is worth hollowing out the relationships that keep me whole.',
        traits: { fear: 0.2, authenticity: 0.2 },
      },
      {
        text: 'I negotiate. There\'s always a third option if you push hard enough.',
        traits: { control: 0.3, action: 0.1 },
      },
      {
        text: 'I agonize. Both paths feel like a betrayal of something I care about.',
        traits: { awareness: 0.2, fear: 0.2 },
      },
    ],
  },

  // w10: Your relationship with silence
  {
    id: 'w10',
    phase: 'warmup',
    text: 'What is your honest relationship with silence?',
    options: [
      {
        text: 'Silence is where I hear myself most clearly. I seek it out.',
        traits: { awareness: 0.3, authenticity: 0.1 },
      },
      {
        text: 'I\'m fine with silence — as long as I chose it. Imposed silence feels like erasure.',
        traits: { control: 0.3, authenticity: 0.1 },
      },
      {
        text: 'Silence makes me uneasy. My mind fills it with things I\'d rather not think about.',
        traits: { fear: 0.2, awareness: 0.1 },
      },
      {
        text: 'I like the idea of silence more than the reality of it.',
        traits: { authenticity: 0.2, fear: 0.1 },
      },
    ],
  },
] as const satisfies readonly Question[]

export const mirrorQuestions: readonly Question[] = [
  // m1: What were you actually thinking at the party?
  {
    id: 'm1',
    phase: 'mirror',
    text: 'You said "{q0_answer}" at the party. But what were you actually thinking underneath that choice?',
    options: [
      {
        text: 'I was performing. Calculating the version of me most likely to be accepted.',
        traits: { authenticity: -0.2, awareness: 0.3 },
      },
      {
        text: 'I was genuinely curious about people. Not everyone is hiding something.',
        traits: { authenticity: 0.3, fear: -0.1 },
      },
      {
        text: 'I was afraid. Of judgment, of silence, of being seen and found wanting.',
        traits: { fear: 0.3, authenticity: 0.1 },
      },
    ],
  },

  // m2: Last time you did something purely because you wanted to
  {
    id: 'm2',
    phase: 'mirror',
    text: 'When was the last time you did something purely because you wanted to — not because it was expected, strategic, or safe?',
    options: [
      {
        text: 'Recently. I\'ve gotten better at following my own signal.',
        traits: { action: 0.2, authenticity: 0.2 },
      },
      {
        text: 'I can\'t remember. That realization itself is the answer.',
        traits: { awareness: 0.2, fear: 0.2 },
      },
      {
        text: 'I do things I want all the time — but I disguise them as obligations so nobody questions me.',
        traits: { control: 0.2, authenticity: -0.1, awareness: 0.2 },
      },
      {
        text: 'I\'m not sure I know what I actually want anymore, separate from what I\'ve been trained to want.',
        traits: { fear: 0.2, awareness: 0.3, authenticity: -0.1 },
      },
    ],
  },

  // m3: What do people get wrong about you
  {
    id: 'm3',
    phase: 'mirror',
    text: 'What do people consistently get wrong about you — and why do you let them?',
    options: [
      {
        text: 'They think I\'m confident. I let them because the alternative — being seen as uncertain — feels dangerous.',
        traits: { fear: 0.2, authenticity: -0.2, awareness: 0.2 },
      },
      {
        text: 'They think I don\'t care. I let them because showing how much I care feels like handing over a weapon.',
        traits: { control: 0.2, fear: 0.2, authenticity: -0.1 },
      },
      {
        text: 'They think I have it together. I let them because I\'m not sure what would happen if I didn\'t.',
        traits: { fear: 0.3, awareness: 0.1 },
      },
      {
        text: 'I\'ve stopped letting them. The energy required to maintain a false read isn\'t worth it anymore.',
        traits: { authenticity: 0.3, action: 0.1 },
      },
    ],
  },

  // m4: Does your answer about mistakes change if it hurts someone?
  {
    id: 'm4',
    phase: 'mirror',
    text: 'Earlier, about the mistake nobody noticed, you said "{q6_answer}." But what if that mistake actually hurt someone? Does your answer change?',
    options: [
      {
        text: 'Yes. Completely. Impact on a person changes everything about what I owe.',
        traits: { authenticity: 0.3, awareness: 0.2 },
      },
      {
        text: 'It should change. But honestly, I might still hesitate. Self-preservation is hard to override.',
        traits: { fear: 0.2, awareness: 0.3 },
      },
      {
        text: 'No. My original answer already accounted for consequences. I don\'t operate on a sliding scale.',
        traits: { control: 0.2, authenticity: 0.1 },
      },
    ],
  },

  // m5: What feeling do you avoid most
  {
    id: 'm5',
    phase: 'mirror',
    text: 'What feeling do you avoid most? Not the one you\'d put on a therapist\'s intake form. The real one.',
    options: [
      {
        text: 'Irrelevance. The fear that I don\'t actually matter to the people or things I\'ve poured myself into.',
        traits: { fear: 0.3, authenticity: 0.1 },
      },
      {
        text: 'Helplessness. Not being able to fix, control, or influence what happens next.',
        traits: { control: 0.3, fear: 0.1 },
      },
      {
        text: 'Exposure. Being truly known and discovering that the real me isn\'t enough.',
        traits: { authenticity: -0.2, fear: 0.3 },
      },
      {
        text: 'Stagnation. Waking up one day and realizing I\'ve been standing still while calling it patience.',
        traits: { action: 0.2, awareness: 0.2 },
      },
    ],
  },

  // m6: What were you really afraid of losing with the dream role?
  {
    id: 'm6',
    phase: 'mirror',
    text: 'About the dream role, you chose "{q8_answer}." What were you really afraid of losing?',
    options: [
      {
        text: 'Safety. The known world feels survivable even when it\'s suffocating.',
        traits: { fear: 0.3, control: -0.1 },
      },
      {
        text: 'Identity. Who am I without the context that shaped me?',
        traits: { awareness: 0.3, authenticity: 0.1 },
      },
      {
        text: 'Control. Moving means rebuilding everything from zero, and I\'m not sure I trust myself to do it.',
        traits: { control: 0.3, fear: 0.1 },
      },
      {
        text: 'Nothing. I was afraid of gaining something I couldn\'t walk back from.',
        traits: { fear: 0.2, action: -0.1, awareness: 0.2 },
      },
    ],
  },

  // m7: Would you want to see exactly how others perceive you?
  {
    id: 'm7',
    phase: 'mirror',
    text: 'If you could see a completely honest dashboard of how every person in your life perceives you, would you look?',
    options: [
      {
        text: 'Yes. Without hesitation. I\'d rather know the truth than live in comfortable delusion.',
        traits: { awareness: 0.3, authenticity: 0.2 },
      },
      {
        text: 'Yes, but I\'d be terrified. Knowing and being ready to know are different things.',
        traits: { awareness: 0.2, fear: 0.2 },
      },
      {
        text: 'No. Not because I\'m afraid, but because other people\'s perceptions are their story, not mine.',
        traits: { authenticity: 0.3, control: 0.1 },
      },
      {
        text: 'I\'d look — but only at specific people. I already know whose perception I\'m worried about.',
        traits: { fear: 0.2, awareness: 0.1, control: 0.1 },
      },
    ],
  },

  // m8: Pattern you keep repeating
  {
    id: 'm8',
    phase: 'mirror',
    text: 'What pattern do you keep repeating — even though some part of you knows it doesn\'t serve you?',
    options: [
      {
        text: 'Overcommitting, then resenting people for needing what I offered.',
        traits: { control: 0.2, awareness: 0.2, authenticity: -0.1 },
      },
      {
        text: 'Starting things with fire, then quietly abandoning them before anyone can judge the result.',
        traits: { fear: 0.3, action: -0.1 },
      },
      {
        text: 'Choosing safety over desire, then telling myself it was wisdom.',
        traits: { fear: 0.2, authenticity: -0.2, awareness: 0.2 },
      },
      {
        text: 'Keeping people at the exact distance where they can\'t disappoint me or know me.',
        traits: { control: 0.3, fear: 0.1 },
      },
    ],
  },

  // m9: Living the life you chose, or the life that chose you?
  {
    id: 'm9',
    phase: 'mirror',
    text: 'Right now — are you living the life you chose, or the life that chose you?',
    options: [
      {
        text: 'I chose this. Not every part, but the trajectory is mine.',
        traits: { control: 0.2, authenticity: 0.2 },
      },
      {
        text: 'Somewhere along the way, I stopped choosing and started maintaining.',
        traits: { awareness: 0.3, action: -0.2 },
      },
      {
        text: 'I\'m actively rebuilding. The old life was inherited; the new one is being designed.',
        traits: { action: 0.3, authenticity: 0.2 },
      },
      {
        text: 'I\'m not sure there\'s a meaningful difference. We tell stories about choice after the fact.',
        traits: { awareness: 0.2, control: -0.1, fear: 0.1 },
      },
    ],
  },

  // m10: What truth about yourself are you hoping this won't say out loud?
  {
    id: 'm10',
    phase: 'mirror',
    text: 'Last one. What truth about yourself are you hoping this quiz won\'t say out loud?',
    options: [
      {
        text: 'That I\'m more afraid than I let on. That the competence is partly armor.',
        traits: { fear: 0.2, authenticity: 0.2, awareness: 0.2 },
      },
      {
        text: 'That I already know what I need to change — and I\'m choosing not to.',
        traits: { awareness: 0.3, action: -0.2 },
      },
      {
        text: 'That the person I present to the world and the person I am alone are further apart than anyone realizes.',
        traits: { authenticity: -0.2, fear: 0.2, awareness: 0.2 },
      },
      {
        text: 'That I care too much about being understood — and that need itself is the cage.',
        traits: { control: 0.2, authenticity: 0.1, fear: 0.1 },
      },
    ],
  },
] as const satisfies readonly Question[]

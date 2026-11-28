/**
 * The voice-to-action pipeline, as data.
 *
 * Both the "How it works" section and the live-demo console render from this
 * one list, so the story and the demo can never drift apart. Each stage carries
 * an icon name (resolved in the UI) and a short, honest description of what the
 * system actually does at that step.
 */

export type StageId =
  | 'speak'
  | 'understand'
  | 'clarify'
  | 'plan'
  | 'consent'
  | 'execute'
  | 'verify'
  | 'replay'

export interface Stage {
  id: StageId
  /** Devanagari verb shown as the stage's native voice. */
  hi: string
  label: string
  /** One line: what happens. */
  summary: string
  /** Two lines: how it works under the hood. */
  detail: string
}

export const STAGES: Stage[] = [
  {
    id: 'speak',
    hi: 'बोलिए',
    label: 'Speak',
    summary: 'A citizen speaks naturally — Hindi, English, Hinglish, Bengali or Tamil.',
    detail:
      'Multilingual speech recognition runs on-device. No commands, no forms — just the way people actually talk.',
  },
  {
    id: 'understand',
    hi: 'समझें',
    label: 'Understand',
    summary: 'The engine extracts intent, category, location, duration and urgency.',
    detail:
      'A deterministic Indic engine fills structured slots and keeps the original transcript for the citizen to review.',
  },
  {
    id: 'clarify',
    hi: 'पूछें',
    label: 'Clarify',
    summary: 'It asks only for what is missing — and remembers everything already given.',
    detail:
      'A conversation state machine asks one question at a time, in the citizen’s language, and never re-asks a known slot.',
  },
  {
    id: 'plan',
    hi: 'योजना',
    label: 'Plan',
    summary: 'A multi-step workflow is assembled: classify, map, generate, validate.',
    detail:
      'Plans are data. Each step declares its dependencies and a consent gate before anything external can run.',
  },
  {
    id: 'consent',
    hi: 'अनुमति',
    label: 'Consent',
    summary: 'The complaint is read back. Nothing is sent without an explicit yes.',
    detail:
      'Approval is bound to the exact payload. A material change re-asks — consent is never assumed or inherited.',
  },
  {
    id: 'execute',
    hi: 'करें',
    label: 'Execute',
    summary: 'The complaint is filed through a connector to the right department.',
    detail:
      'Reasoning never executes. Every action passes a validated tool with declared risk, timeout and retry.',
  },
  {
    id: 'verify',
    hi: 'सत्यापित',
    label: 'Verify',
    summary: 'A reference is recorded only when the system actually returns one.',
    detail:
      'Verification is a value on the record, not a label on a screen. Sandbox data is always marked simulated.',
  },
  {
    id: 'replay',
    hi: 'दोहराएँ',
    label: 'Replay',
    summary: 'A visual, audible timeline of every step — in the citizen’s language.',
    detail:
      'Tap any stage to hear it explained. The receipt shows the reference and its provenance, nothing more.',
  },
]

/** The subset of stages the live demo console walks through, with demo copy. */
export interface DemoStep {
  stage: StageId
  /** Short console line (what the system "says" it is doing). */
  log: string
  /** The visible artefact produced at this step. */
  artifact:
    | { kind: 'transcript'; text: string; lang: string }
    | { kind: 'slots'; rows: [string, string][] }
    | { kind: 'question'; text: string }
    | { kind: 'plan'; steps: string[] }
    | { kind: 'consent'; text: string }
    | { kind: 'receipt'; reference: string; source: string }
    | { kind: 'timeline'; steps: string[] }
  /** Caption shown under the phone. */
  caption: string
}

export const DEMO_STEPS: DemoStep[] = [
  {
    stage: 'speak',
    log: 'listening · hi-IN · on-device ASR',
    artifact: {
      kind: 'transcript',
      text: 'Naali band hone ki wajah se sadak par paani jama ho raha hai. Bachche school jaate waqt phisal jaate hain.',
      lang: 'हिन्दी · Hinglish',
    },
    caption: 'Kamla speaks for 20 seconds — messy, code-switched, real.',
  },
  {
    stage: 'understand',
    log: 'intent=municipal_complaint · slots filled',
    artifact: {
      kind: 'slots',
      rows: [
        ['Category', 'Drainage / waterlogging'],
        ['Location', 'Central Market, Lajpat Nagar'],
        ['Duration', '4 days'],
        ['Urgency', 'High — child safety'],
        ['Department', 'Delhi Jal Board'],
      ],
    },
    caption: 'Intent and slots extracted; the original transcript is preserved.',
  },
  {
    stage: 'clarify',
    log: 'missing=none · asking nothing',
    artifact: {
      kind: 'question',
      text: 'Sab samajh gaya. Bas ek baar sun lijiye — theek hai?',
    },
    caption: 'Nothing was missing, so it asks nothing — it reads back instead.',
  },
  {
    stage: 'plan',
    log: 'plan compiled · 6 steps · consent gate armed',
    artifact: {
      kind: 'plan',
      steps: [
        'Classify → municipal',
        'Map jurisdiction → Delhi Jal Board',
        'Generate complaint body',
        'Validate required fields',
        'Present for consent',
        'Submit + verify',
      ],
    },
    caption: 'A plan is assembled as data — every step declared, gated on consent.',
  },
  {
    stage: 'consent',
    log: 'awaiting explicit approval · payload-bound',
    artifact: {
      kind: 'consent',
      text: '“…please clean the blocked drain near Central Market. Children are slipping.” — Send this?',
    },
    caption: 'The exact text is read aloud. Nothing moves until Kamla says yes.',
  },
  {
    stage: 'execute',
    log: 'connector=mockMcd · mode=sandbox',
    artifact: {
      kind: 'receipt',
      reference: 'DJB-2026-114207',
      source: 'JANSETU sandbox · simulated',
    },
    caption: 'Filed through the connector. The sandbox returns a reference — labelled simulated.',
  },
  {
    stage: 'verify',
    log: 'verification=mode:sandbox · not official',
    artifact: {
      kind: 'receipt',
      reference: 'DJB-2026-114207',
      source: 'Simulated — no official confirmation',
    },
    caption: 'A sandbox reference is never dressed up as official verification.',
  },
  {
    stage: 'replay',
    log: 'replay ready · 8 steps · hi / en / bn',
    artifact: {
      kind: 'timeline',
      steps: ['Request', 'Understood', 'Location', 'Department', 'Generated', 'Consent', 'Filed', 'Receipt'],
    },
    caption: 'A replay she can hear in her own language — the whole thing, transparently.',
  },
]
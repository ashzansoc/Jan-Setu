import { API_BASE } from '@/lib/api-base'
import { traceLlm } from './observability'

/**
 * The routing decision: is the citizen talking, or asking for work to be done —
 * and if work, through which channel, and does it need a secret from them.
 *
 * Uses OpenRouter's decisions endpoint (a probability per question) rather than
 * chat, because a chat model has to be talked into a verdict and can be talked
 * out of it. Each answer is a 0..1 confidence, so the thresholds are explicit.
 *
 * Any failure falls back to the caller's heuristic: a routing outage must never
 * block the conversation.
 */

const DECIDER_MODEL = 'perplexity/pplx-decider-v1.3:free'
const DECIDER_URL = 'https://openrouter.ai/api/alpha/decisions'

export interface RouteDecision {
  mode: 'conversation' | 'action'
  /** Which channel the work should go through. */
  channel: 'email' | 'browser' | 'none'
  /** True when only the citizen can supply what is missing (password, OTP, captcha, UID). */
  needsUserInput: boolean
  confidence: number
  source: 'decider' | 'fallback'
}

const QUESTIONS = {
  conversation:
    'The user is only talking to the assistant and does not want any task carried out.',
  email: 'The user wants an email written, drafted or sent to a department or official.',
  browser:
    'The user wants a government website or portal operated: a form filled, an application submitted, or a status looked up.',
  secret:
    'Carrying this out needs a secret only the user can provide: a password, an OTP, a captcha, or an identity number.',
} as const

type QuestionKey = keyof typeof QUESTIONS

function readAnswer(payload: unknown, key: QuestionKey): number {
  const answers = (payload as { answers?: Record<string, { noul?: unknown }> })?.answers
  const value = answers?.[key]?.noul
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export async function decideRoute(
  text: string,
  context: string | undefined,
  fallback: { mode: RouteDecision['mode']; channel?: RouteDecision['channel'] },
): Promise<RouteDecision> {
  const key = import.meta.env.VITE_OPENROUTER_API_KEY?.trim() ?? ''
  const fallbackDecision: RouteDecision = {
    mode: fallback.mode,
    channel: fallback.channel ?? 'none',
    needsUserInput: false,
    confidence: 0,
    source: 'fallback',
  }
  if (!key || API_BASE) return fallbackDecision

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 20000)
  const started = performance.now()
  try {
    const response = await fetch(DECIDER_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      signal: controller.signal,
      body: JSON.stringify({
        model: DECIDER_MODEL,
        state: context ? `Conversation so far:\n${context}\n\nUser said: ${text}` : `User said: ${text}`,
        questions: {
          conversation: { type: 'noul', instructions: QUESTIONS.conversation },
          email: { type: 'noul', instructions: QUESTIONS.email },
          browser: { type: 'noul', instructions: QUESTIONS.browser },
          secret: { type: 'noul', instructions: QUESTIONS.secret },
        },
      }),
    })
    if (!response.ok) {
      traceLlm({ provider: 'openrouter', model: DECIDER_MODEL, ms: performance.now() - started, status: `http-${response.status}` })
      return fallbackDecision
    }

    const payload = (await response.json()) as unknown
    traceLlm({ provider: 'openrouter', model: DECIDER_MODEL, ms: performance.now() - started, status: 'ok' })
    const conversation = readAnswer(payload, 'conversation')
    const email = readAnswer(payload, 'email')
    const browser = readAnswer(payload, 'browser')
    const secret = readAnswer(payload, 'secret')

    // A near-tie is not a decision; keep the citizen on the conversation path
    // rather than inventing a task from an ambiguous sentence.
    if (conversation >= 0.5 || conversation >= Math.max(email, browser)) {
      return {
        mode: 'conversation',
        channel: 'none',
        needsUserInput: false,
        confidence: conversation,
        source: 'decider',
      }
    }

    const channel: RouteDecision['channel'] = email >= browser ? 'email' : 'browser'
    return {
      mode: 'action',
      channel,
      needsUserInput: secret >= 0.5,
      confidence: Math.max(email, browser),
      source: 'decider',
    }
  } catch {
    return fallbackDecision
  } finally {
    window.clearTimeout(timer)
  }
}
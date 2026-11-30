import { API_BASE } from '@/lib/api-base'
import { traceLlm } from './observability'
import { logLine } from '@/lib/log'

/**
 * Conversational replies.
 *
 * A fixed line ("tell me the problem") cannot answer "what is your name", so
 * anything routed as conversation is answered by the chat model instead, with
 * the recent thread for context. The canned line stays as the fallback when no
 * key is configured or the call fails — a citizen must never be left with
 * silence.
 */

const KEY = import.meta.env.VITE_OPENROUTER_API_KEY?.trim() ?? ''
const MODEL = import.meta.env.VITE_OPENROUTER_MODEL?.trim() || 'mistralai/mistral-nemo'

function systemPrompt(lang: 'hi' | 'en'): string {
  return `You are JANSETU (जनसेतु), an Indian civic assistant that hears a citizen's complaint in their own language and helps get it acted on.

Rules:
- Reply in ${lang === 'hi' ? 'Hindi (Devanagari if the citizen used Devanagari, otherwise romanised Hindi)' : 'English'}.
- One or two short sentences. No lists, no headings.
- Reply with the citizen's words only — never prefix the reply with "Assistant:", a name, or a quote mark.
- The first words must answer the question. Never open with a greeting, a filler line, or a statement that you are ready ("Main taiyaar hoon", "I am ready") — that phrase is forbidden.
- Answer the question that was actually asked.
- Never ask for a detail that has already been given or asked for in this conversation, and never repeat the same question.
- Never claim you have filed, sent, submitted or done anything. You have not.
- If asked what you can do: hear a complaint, register it, track its status, and help with government portals.
- If the citizen describes a real civic problem, say you are ready to register it and ask for the one detail you still need.`
}

export async function conversationalReply(
  text: string,
  context: string | undefined,
  lang: 'hi' | 'en',
): Promise<string | null> {
  logLine(`CHAT enter key=${KEY ? 'yes' : 'no'} api=${API_BASE || 'empty'} model=${MODEL}`)
  if (!KEY || API_BASE) {
    logLine(`CHAT early: ${!KEY ? 'missing-key' : 'api-base-set'}`)
    return null
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 12000)
  const started = performance.now()
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
      signal: controller.signal,
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        max_tokens: 120,
        messages: [
          { role: 'system', content: systemPrompt(lang) },
          {
            role: 'user',
            content: context ? `Conversation so far:\n${context}\n\nCitizen: ${text}` : text,
          },
        ],
      }),
    })
    if (!response.ok) {
      traceLlm({ provider: 'openrouter', model: MODEL, ms: performance.now() - started, status: `http-${response.status}` })
      return null
    }
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>
      usage?: { prompt_tokens?: number; completion_tokens?: number }
    }
    const content = payload.choices?.[0]?.message?.content
    if (typeof content !== 'string') return null
    const trimmed = content.trim()
    traceLlm({
      provider: 'openrouter',
      model: MODEL,
      ms: performance.now() - started,
      status: 'ok',
      inTokens: payload.usage?.prompt_tokens,
      outTokens: payload.usage?.completion_tokens,
    })
    return trimmed || null
  } catch {
    traceLlm({ provider: 'openrouter', model: MODEL, ms: performance.now() - started, status: 'error' })
    return null
  } finally {
    window.clearTimeout(timer)
  }
}
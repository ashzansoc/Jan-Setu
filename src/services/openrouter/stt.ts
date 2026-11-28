/**
 * Speech-to-text through OpenRouter's audio transcription endpoint
 * (openai/whisper-large-v3).
 *
 * Whisper handles 99+ languages and the common containers, so the clip is sent
 * as recorded. The response field is `text`.
 */

const ENDPOINT = 'https://openrouter.ai/api/v1/audio/transcriptions'
const KEY = import.meta.env.VITE_OPENROUTER_API_KEY?.trim() ?? ''
const MODEL = import.meta.env.VITE_STT_MODEL?.trim() || 'openai/whisper-large-v3'

export function isWhisperSttActive(): boolean {
  return KEY.length > 0
}

export async function transcribeBlobWhisper(blob: Blob, lang?: string): Promise<string | null> {
  if (!KEY || blob.size === 0) return null

  const form = new FormData()
  const extension = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('wav') ? 'wav' : 'webm'
  form.append('file', blob, `clip.${extension}`)
  form.append('model', MODEL)
  // A hint only: the citizen mixes Hindi and English, and forcing one language
  // is what garbled earlier attempts.
  const code = lang?.slice(0, 2).toLowerCase()
  if (code === 'hi' || code === 'en') form.append('language', code)

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { authorization: `Bearer ${KEY}` },
      body: form,
    })
    if (!response.ok) {
      console.warn('[jansetu voice] Whisper STT failed', response.status)
      return null
    }
    const data = (await response.json()) as { text?: unknown }
    return typeof data.text === 'string' && data.text.trim() ? data.text.trim() : null
  } catch {
    return null
  }
}
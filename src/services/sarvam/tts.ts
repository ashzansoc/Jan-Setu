import { useSpeakingLevel } from '@/state/conversation'

/**
 * Sarvam AI (bulbul) text-to-speech.
 *
 * Replaces ElevenLabs as the speaking voice: the endpoint returns JSON with a
 * base64 WAV in `audios`, which is decoded and played. Any failure resolves
 * false so the caller can fall back — a missing voice must never end the turn.
 */

const ENDPOINT = 'https://api.sarvam.ai/text-to-speech'
const KEY = import.meta.env.VITE_SARVAM_API_KEY?.trim() ?? ''
const SPEAKER = import.meta.env.VITE_SARVAM_SPEAKER?.trim() || 'shubh_enhi_ads'
const MODEL = import.meta.env.VITE_SARVAM_MODEL?.trim() || 'bulbul:v4-flash'

export interface SarvamSpeakOptions {
  lang?: string
  rate?: number
  onStart?: () => void
  onEnd?: () => void
  onLevel?: (level: number) => void
}

let current: HTMLAudioElement | null = null

/** Stops any Sarvam playback in progress (used when a turn is cancelled). */
export function cancelSarvamSpeech(): void {
  if (!current) return
  current.pause()
  current.removeAttribute('src')
  current.load()
  current = null
  useSpeakingLevel.getState().setLevel(0)
}

/** True while a Sarvam clip is playing, so the mic does not record it. */
export function isSarvamSpeaking(): boolean {
  return current !== null && !current.paused
}

export function isSarvamActive(): boolean {
  return KEY.length > 0
}

/** "hi-IN"/"hi" → "hi-IN"; anything else falls back to Indian English. */
function languageCode(lang?: string): string {
  const value = (lang ?? '').toLowerCase()
  if (value.startsWith('hi')) return 'hi-IN'
  if (value.startsWith('bn')) return 'bn-IN'
  if (value.startsWith('ta')) return 'ta-IN'
  if (value.startsWith('te')) return 'te-IN'
  if (value.startsWith('kn')) return 'kn-IN'
  if (value.startsWith('ml')) return 'ml-IN'
  if (value.startsWith('gu')) return 'gu-IN'
  return 'en-IN'
}

function base64ToBlob(base64: string, type = 'audio/wav'): Blob {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type })
}

export async function speakWithSarvam(
  text: string,
  options: SarvamSpeakOptions = {},
): Promise<boolean> {
  if (!KEY) return false

  let response: Response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'api-subscription-key': KEY },
      body: JSON.stringify({
        text,
        language_code: languageCode(options.lang),
        speaker: SPEAKER,
        model: MODEL,
        pace: options.rate ?? 1,
        speech_sample_rate: 24000,
      }),
    })
  } catch {
    return false
  }
  if (!response.ok) {
    console.warn('[jansetu voice] Sarvam TTS failed', response.status)
    return false
  }

  let payload: { audios?: unknown }
  try {
    payload = (await response.json()) as { audios?: unknown }
  } catch {
    return false
  }
  const audio = Array.isArray(payload.audios) ? payload.audios[0] : undefined
  if (typeof audio !== 'string' || !audio) return false

  let url: string
  try {
    url = URL.createObjectURL(base64ToBlob(audio))
  } catch {
    return false
  }

  cancelSarvamSpeech()
  const element = new Audio(url)
  current = element
  options.onStart?.()

  return new Promise<boolean>((resolve) => {
    let settled = false
    const finish = (handled: boolean) => {
      if (settled) return
      settled = true
      window.clearTimeout(guard)
      if (current === element) current = null
      URL.revokeObjectURL(url)
      useSpeakingLevel.getState().setLevel(0)
      options.onLevel?.(0)
      options.onEnd?.()
      resolve(handled)
    }
    // A stalled element must not wedge the turn.
    const guard = window.setTimeout(() => finish(false), 20000)

    element.onended = () => finish(true)
    element.onerror = () => finish(false)
    void element.play().catch(() => finish(false))
  })
}
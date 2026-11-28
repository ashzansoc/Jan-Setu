/**
 * Sarvam AI speech-to-text (saaras v4).
 *
 * The WebView's getUserMedia is the only capture path available in this shell,
 * so the clip is recorded with MediaRecorder and transcribed here. The response
 * field is `transcript`, not `text`.
 */

const ENDPOINT = 'https://api.sarvam.ai/speech-to-text'
const KEY = import.meta.env.VITE_SARVAM_API_KEY?.trim() ?? ''
const MODEL = import.meta.env.VITE_SARVAM_STT_MODEL?.trim() || 'saaras:v4'

export function isSarvamSttActive(): boolean {
  return KEY.length > 0
}

export async function transcribeBlobSarvam(blob: Blob, _lang?: string): Promise<string | null> {
  if (!KEY || blob.size === 0) return null

  const form = new FormData()
  const extension = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('wav') ? 'wav' : 'webm'
  form.append('file', blob, `clip.${extension}`)
  form.append('model', MODEL)
  // No forced language: the citizen mixes Hindi and English freely, and
  // pinning hi-IN turns English speech into garbled Hindi. Sarvam detects it.

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'api-subscription-key': KEY },
      body: form,
    })
    if (!response.ok) {
      console.warn('[jansetu voice] Sarvam STT failed', response.status)
      return null
    }
    const data = (await response.json()) as { transcript?: unknown }
    return typeof data.transcript === 'string' && data.transcript.trim() ? data.transcript.trim() : null
  } catch {
    return null
  }
}
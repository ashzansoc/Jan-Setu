/**
 * Sarvam Saaras v4 speech-to-text — server side only.
 *
 * The API key lives here and never reaches the app bundle. The client records
 * short VAD segments and posts each one to `/api/stt`; this module forwards it
 * to Sarvam with Hindi pinned, transcribe mode, and a colloquial keyterm list.
 */

const ENDPOINT = 'https://api.sarvam.ai/speech-to-text'

const apiKey = () => process.env.SARVAM_API_KEY?.trim() ?? ''
const model = () => process.env.SARVAM_MODEL?.trim() || 'saaras:v4'

/**
 * Words a generic model mangles in Indian Hindi. Sarvam accepts up to 50 terms
 * (64 chars each) and only applies them on saaras:v4.
 */
const KEYTERMS = [
  'mereko', 'tereko', 'aap', 'mujhe', 'suniye', 'sun raha', 'sun rahi',
  'kachra', 'kooda', 'gandagi', 'naali', 'nala', 'paani', 'bijli',
  'mcd', 'nagar nigam', 'ward', 'mohalla', 'gali', 'saamne', 'bahar',
  'shikayat', 'adhikari', 'aafsar', 'portal', 'complaint', 'samasya',
  'ghar', 'kaam', 'nahi', 'hain', 'rahe', 'rahi', 'pada', 'padi',
]

export function isSarvamSttConfigured(): boolean {
  return apiKey().length > 0
}

export function sarvamSttModel(): string {
  return model()
}

/**
 * Transcribe one audio segment. Returns null for an empty result — the caller
 * must never turn that into invented text.
 */
export async function transcribeSegment(file: File, lang?: string, mode = 'transcribe'): Promise<string | null> {
  const key = apiKey()
  if (!key || file.size === 0) return null

  const form = new FormData()
  form.append('file', file, file.type.includes('wav') ? 'segment.wav' : 'segment.webm')
  form.append('model', model())
  // Hindi pinned per requirement; saaras v4 still handles code-switched
  // English words inside Hindi speech.
  form.append('language_code', lang?.toLowerCase().startsWith('en') ? 'en-IN' : 'hi-IN')
  form.append('mode', mode === 'codemix' ? 'codemix' : 'transcribe')
  form.append('keyterms', JSON.stringify(KEYTERMS))

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'api-subscription-key': key },
    body: form,
    signal: AbortSignal.timeout(25000),
  })

  if (!response.ok) throw new Error(`sarvam-status-${response.status}`)

  const data = (await response.json()) as { transcript?: unknown }
  if (typeof data.transcript !== 'string') return null
  const trimmed = data.transcript.trim()
  return trimmed || null
}
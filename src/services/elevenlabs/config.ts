import { API_BASE } from '@/lib/api-base'
import { getRemoteConfig, fetchAndActivate } from 'firebase/remote-config'
import { getFirebaseApp } from '@/lib/firebase/client'
/**
 * Client-side view of the voice configuration.
 *
 * This mirrors the shape returned by `GET /api/voice/config`. The API key is
 * never part of it — the browser only learns whether ElevenLabs is wired up.
 */
export interface VoiceConfig {
  configured: boolean
  provider: 'elevenlabs' | 'webspeech'
  voiceId: string
  ttsModel: string
  sttModel: string
  /** Set when a key is missing, so the fallback can be explained. */
  issue?: string
}

/**
 * Absolute API origin for builds that have no dev-server proxy.
 *
 * The web build uses relative `/api` paths through the Vite proxy. A bundled
 * native app has no proxy, so it targets the API on the host directly —
 * the iOS Simulator shares the host's network stack, so 127.0.0.1 resolves.
 */
export { API_BASE }

/**
 * Direct mode: the key ships in the app, so the capability descriptor comes
 * from the build environment instead of a server round-trip.
 */
const ENV_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY?.trim() ?? ''
const ENV_CONFIG: VoiceConfig | null = ENV_KEY
  ? {
      configured: true,
      provider: 'elevenlabs',
      voiceId: import.meta.env.VITE_ELEVENLABS_VOICE_ID?.trim() || 'P1bg08DkjqiVEzOn76yG',
      ttsModel: import.meta.env.VITE_ELEVENLABS_TTS_MODEL_ID?.trim() || 'eleven_v4_turbo',
      sttModel: import.meta.env.VITE_ELEVENLABS_STT_MODEL_ID?.trim() || 'scribe_v1',
    }
  : null

const FALLBACK: VoiceConfig = {
  configured: false,
  provider: 'webspeech',
  voiceId: 'P1bg08DkjqiVEzOn76yG',
  ttsModel: 'eleven_v4_turbo',
  sttModel: 'scribe_v3_live',
  issue: 'voice config unavailable',
}

let remoteKey: string | null = null

/**
 * The key can live in Firebase Remote Config instead of the bundle. The app
 * fetches it at runtime, so the shipped JS contains no credential; anyone who
 * can run the app can still read it, so treat it as obfuscation, not security.
 */
export async function getVoiceKey(): Promise<string> {
  if (ENV_KEY) return ENV_KEY
  if (remoteKey !== null) return remoteKey
  try {
    const rc = getRemoteConfig(getFirebaseApp())
    rc.defaultConfig = { elevenlabs_api_key: '' }
    await fetchAndActivate(rc)
    const value = (rc as unknown as { getValue: (key: string) => { asString: () => string } }).getValue(
      'elevenlabs_api_key',
    )
    remoteKey = value.asString().trim()
  } catch {
    remoteKey = ''
  }
  return remoteKey ?? ''
}

let cached: VoiceConfig | null = null
let inflight: Promise<VoiceConfig> | null = null

/**
 * Asks the API process whether ElevenLabs is wired up. The API key itself is
 * never sent to the browser — only this capability descriptor.
 */
export async function loadVoiceConfig(): Promise<VoiceConfig> {
  if (cached) return cached
  if (inflight) return inflight

  inflight = (async () => {
    if (!API_BASE && ENV_CONFIG) {
      cached = ENV_CONFIG
      console.info(`[jansetu voice] ElevenLabs active from build config (voice ${ENV_CONFIG.voiceId}).`)
      return cached
    }
    if (!API_BASE) {
      // No build-time key: try Firebase Remote Config (elevenlabs_api_key).
      const key = await getVoiceKey()
      if (key) {
        cached = {
          configured: true,
          provider: 'elevenlabs',
          voiceId: import.meta.env.VITE_ELEVENLABS_VOICE_ID?.trim() || 'P1bg08DkjqiVEzOn76yG',
          ttsModel: import.meta.env.VITE_ELEVENLABS_TTS_MODEL_ID?.trim() || 'eleven_v4_turbo',
          sttModel: import.meta.env.VITE_ELEVENLABS_STT_MODEL_ID?.trim() || 'scribe_v1',
        }
        console.info('[jansetu voice] ElevenLabs active from Firebase Remote Config.')
        return cached
      }
    }
    try {
      const response = await fetch(`${API_BASE}/api/voice/config`, { headers: { accept: 'application/json' } })
      if (!response.ok) {
        console.info('[jansetu voice] ElevenLabs config unavailable — using Web Speech.')
        return { ...FALLBACK }
      }
      const data = (await response.json()) as VoiceConfig
      cached = data
      if (!data.configured) {
        console.info('[jansetu voice] ElevenLabs not configured — using Web Speech.', data.issue ?? '')
      } else {
        console.info(`[jansetu voice] ElevenLabs active (voice ${data.voiceId}).`)
      }
      return data
    } catch {
      console.info('[jansetu voice] ElevenLabs config request failed — using Web Speech.')
      return { ...FALLBACK }
    } finally {
      inflight = null
    }
  })()

  return inflight
}

/** Synchronous read for call sites that cannot await. */
export function peekVoiceConfig(): VoiceConfig {
  return cached ?? FALLBACK
}

export function isElevenLabsActive(): boolean {
  return peekVoiceConfig().configured
}
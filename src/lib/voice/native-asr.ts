import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import type { AsrErrorCode, AsrHandlers, AsrSession } from './asr'

/**
 * On-device speech recognition through Android's SpeechRecognizer.
 *
 * The packaged app normally transcribes through the API's ElevenLabs endpoint.
 * When that service cannot be reached — no API process running, no network —
 * this path keeps the microphone usable instead of reporting voice as
 * unavailable. The trade-off is the platform recogniser's own language support
 * and no server-side model, but a spoken turn still works offline.
 */

export function isNativeAsrSupported(): boolean {
  return Capacitor.isNativePlatform() && typeof SpeechRecognition?.start === 'function'
}

/** True when the device actually has a recognition service installed. */
export async function nativeAsrAvailable(): Promise<boolean> {
  if (!isNativeAsrSupported()) return false
  try {
    const { available } = await SpeechRecognition.available()
    return available === true
  } catch {
    return false
  }
}

export function startNativeAsr(options: {
  lang: string
  handlers: AsrHandlers
  /** Close the turn after this much trailing silence. */
  silenceMs?: number
}): AsrSession {
  const { lang, handlers, silenceMs = 2500 } = options

  let stopped = false
  let sawResult = false
  let finalText = ''
  let silenceTimer: number | undefined
  let maxTimer: number | undefined
  let stopFallback: number | undefined

  const clearTimers = () => {
    if (silenceTimer !== undefined) window.clearTimeout(silenceTimer)
    if (maxTimer !== undefined) window.clearTimeout(maxTimer)
    if (stopFallback !== undefined) window.clearTimeout(stopFallback)
  }

  const finish = (reason: 'user' | 'silence' | 'error') => {
    if (stopped) return
    stopped = true
    clearTimers()
    void SpeechRecognition.removeAllListeners().catch(() => {})
    if (reason === 'error') {
      handlers.onEnd?.('error')
      return
    }
    const text = finalText.trim()
    if (text) handlers.onFinal?.(text)
    handlers.onEnd?.(reason)
  }

  const armSilence = (delayMs: number = silenceMs) => {
    if (silenceTimer !== undefined) window.clearTimeout(silenceTimer)
    silenceTimer = window.setTimeout(() => {
      if (!sawResult) handlers.onError?.('no-speech')
      finish('silence')
    }, delayMs)
  }

  const attempt = async (retried: boolean): Promise<void> => {
    try {
      const permission = await SpeechRecognition.requestPermissions()
      if (permission.speechRecognition !== 'granted') {
        handlers.onError?.('denied')
        finish('error')
        return
      }

      // A retry must not stack a second set of listeners on the first set.
      await SpeechRecognition.removeAllListeners().catch(() => {})

      await SpeechRecognition.addListener('micLevel', (data: { level?: number }) => {
        if (stopped) return
        handlers.onLevel?.(data.level ?? 0)
      })

      await SpeechRecognition.addListener('partialResults', (data: { matches?: string[] }) => {
        const text = data.matches?.[0] ?? ''
        if (!text || stopped) return
        sawResult = true
        // Keep the latest transcript as the final text: with partial results
        // this listener is the only place the words arrive, so dropping it
        // would make the turn end with nothing to ingest.
        finalText = text
        armSilence()
        handlers.onInterim?.(text)
      })

      handlers.onStart?.()
      maxTimer = window.setTimeout(() => finish('silence'), 30000)

      // With `partialResults` the plugin resolves as soon as it starts and
      // carries no payload — the transcript arrives through the listener, and
      // the turn ends on silence or on `stop()`. Reading `.matches` off this
      // empty result threw "undefined is not an object", which the UI reported
      // as "no microphone found".
      const result = await SpeechRecognition.start({
        language: lang,
        maxResults: 1,
        partialResults: true,
        popup: false,
      })
      const immediate = result?.matches?.[0]
      if (immediate) {
        finalText = immediate
        finish('user')
      } else {
        // The recogniser needs longer than the trailing-silence gap to produce
        // its first partial result; ending at 2.5s cut people off mid-sentence.
        armSilence(Math.max(silenceMs, 12000))
      }
    } catch (cause) {
      // The platform rejects with a plain message, so classify it rather than
      // lumping every failure under "no microphone": a call in progress holds
      // the audio session and must not be reported as missing hardware.
      const detail = (cause as { message?: string } | null)?.message ?? 'unknown'
      const lower = detail.toLowerCase()
      const code: AsrErrorCode =
        lower.includes('already in use') || lower.includes('busy')
          ? 'busy'
          : lower.includes('permission')
            ? 'denied'
            : 'unavailable'
      // The audio session may still be settling after a spoken reply or a
      // previous turn. One short retry keeps that race from being reported as
      // missing hardware.
      if (!retried && (code === 'busy' || code === 'unavailable')) {
        await new Promise((resolve) => window.setTimeout(resolve, 700))
        if (!stopped) {
          await attempt(false)
          return
        }
      }
      handlers.onError?.(code, detail)
      finish('error')
    }
  }

  void attempt(true)

  return {
    stop: () => {
      if (stopped) return
      void SpeechRecognition.stop().catch(() => {})
      // The platform usually resolves start() with the final transcript; if it
      // does not, close the turn anyway rather than leaving the mic open.
      stopFallback = window.setTimeout(() => finish('user'), 1500)
    },
    abort: () => {
      if (stopped) return
      void SpeechRecognition.stop().catch(() => {})
      finish('error')
    },
  }
}
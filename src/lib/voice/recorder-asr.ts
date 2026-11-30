import { API_BASE, apiUrl } from '@/lib/api-base'
import { transcribeBlobWhisper } from '@/services/openrouter/stt'
import { isSarvamSttActive, transcribeBlobSarvam } from '@/services/sarvam/stt'

/**
 * Speech recognition that works where the Web Speech API does not.
 *
 * WKWebView — i.e. the packaged iOS app — exposes no `SpeechRecognition`, so
 * the browser recogniser is unavailable there even with microphone permission.
 * This path records a clip with MediaRecorder and sends it to the API's
 * ElevenLabs transcriber, which does work inside the native shell.
 *
 * Trade-off, stated plainly: there is no live interim transcript while the user
 * speaks. The text arrives once the turn ends.
 */

export type RecorderErrorCode = 'denied' | 'unavailable' | 'busy' | 'network' | 'empty'

export interface RecorderHandlers {
  onStart?: () => void
  onFinal?: (text: string) => void
  onError?: (code: RecorderErrorCode) => void
  onEnd?: (reason: 'user' | 'silence' | 'error') => void
}

export interface RecorderSession {
  stop: () => void
  abort: () => void
}

function mapMediaError(error: unknown): RecorderErrorCode {
  const name = (error as { name?: string } | null)?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'unavailable'
  if (name === 'NotReadableError' || name === 'TrackStartError') return 'busy'
  return 'unavailable'
}

/**
 * Recognisers annotate audio they cannot understand — "[beep]", "[music]",
 * "[बीप की आवाज़]". Those are not utterances and must never become a turn.
 */
export function isNonSpeechTranscript(text: string): boolean {
  const value = text.trim()
  if (!value) return true
  if (value.length < 3) return true
  // A fully bracketed stage direction, e.g. "[बीप की आवाज़]".
  if (/^[\[(][^\])]*[\])]$/.test(value)) return true
  // Bracketed annotation anywhere with little else around it.
  const stripped = value.replace(/[\[(][^\])]*[\])]/g, '').trim()
  if (stripped.length < 3) return true
  return false
}

export function isRecorderSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia
  )
}

/**
 * Records until `stop()` is called (or `silenceMs` of quiet passes), then
 * transcribes the clip. Mirrors the AsrSession lifecycle so the caller can swap
 * between the two without branching everywhere.
 */

/**
 * Re-encode a recorded clip to 16 kHz mono PCM WAV.
 *
 * iOS MediaRecorder produces AAC in an mp4 container; a container the
 * transcriber mis-parses comes back as confident nonsense. WAV is unambiguous,
 * and 16 kHz mono is what the speech models expect.
 */
async function toWav(blob: Blob): Promise<Blob | null> {
  try {
    const bytes = await blob.arrayBuffer()
    const context = new AudioContext()
    const buffer = await context.decodeAudioData(bytes.slice(0))
    await context.close()

    const targetRate = 16000
    const frames = Math.floor(buffer.length * (targetRate / buffer.sampleRate))
    const offline = new OfflineAudioContext(1, frames, targetRate)
    const source = offline.createBufferSource()
    source.buffer = buffer
    source.connect(offline.destination)
    source.start()
    const rendered = await offline.startRendering()

    const channel = rendered.getChannelData(0)
    const data = new ArrayBuffer(44 + channel.length * 2)
    const view = new DataView(data)
    const writeString = (offset: number, value: string) => {
      for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i))
    }
    writeString(0, 'RIFF')
    view.setUint32(4, 36 + channel.length * 2, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, targetRate, true)
    view.setUint32(28, targetRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, channel.length * 2, true)
    let offset = 44
    for (let i = 0; i < channel.length; i += 1) {
      const sample = Math.max(-1, Math.min(1, channel[i]))
      view.setInt16(offset, sample * 0x7fff, true)
      offset += 2
    }
    return new Blob([data], { type: 'audio/wav' })
  } catch {
    return null
  }
}

export function startRecorderAsr(options: {
  lang: string
  handlers: RecorderHandlers
  /** Live 0..1 input level, so the orb and level meter react to the real mic. */
  onLevel?: (level: number) => void
  silenceMs?: number
  maxMs?: number
}): RecorderSession {
  const { lang, handlers, onLevel, silenceMs = 2200, maxMs = 30000 } = options

  let stream: MediaStream | null = null
  let recorder: MediaRecorder | null = null
  let chunks: Blob[] = []
  let stopping = false
  let finished = false
  let silenceTimer: number | undefined
  let maxTimer: number | undefined
  let audioContext: AudioContext | null = null
  let analyserFrame = 0
  /** Did the clip ever contain speech-level energy? Silence must not be sent. */
  let sawSpeech = false
  /** How long speech-level energy was actually present, in ms. */
  let speechMs = 0
  let speechSince = 0

  const cleanup = () => {
    onLevel?.(0)
    if (silenceTimer !== undefined) window.clearTimeout(silenceTimer)
    if (maxTimer !== undefined) window.clearTimeout(maxTimer)
    if (analyserFrame) cancelAnimationFrame(analyserFrame)
    stream?.getTracks().forEach((track) => track.stop())
    stream = null
    if (audioContext) {
      void audioContext.close().catch(() => {})
      audioContext = null
    }
  }

  const finish = async (reason: 'user' | 'silence' | 'error') => {
    if (finished) return
    finished = true
    cleanup()

    if (reason === 'error' || !chunks.length) {
      handlers.onEnd?.(reason)
      return
    }

    // Never transcribe silence: the recogniser will happily invent words for an
    // empty clip, which is what produced a turn from no speech at all.
    if (speechMs > 0 && speechMs < 120) {
      handlers.onError?.('empty')
      handlers.onEnd?.('silence')
      return
    }

    const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' })
    if (blob.size < 1200) {
      // Too short to contain speech — treat as an empty turn, not an error.
      handlers.onError?.('empty')
      handlers.onEnd?.('silence')
      return
    }

    // Prefer a normalised WAV; fall back to the raw clip if decoding fails.
    const wav = await toWav(blob)
    const upload = wav ?? blob

    const form = new FormData()
    form.append('file', upload, wav ? 'clip.wav' : blob.type.includes('mp4') ? 'clip.m4a' : 'clip.webm')
    if (lang) form.append('language_code', lang)

    let text = ''
    if (API_BASE) {
      try {
        const response = await fetch(apiUrl('/api/voice/transcribe'), { method: 'POST', body: form })
        if (!response.ok) {
          handlers.onError?.(response.status === 501 ? 'unavailable' : 'network')
          handlers.onEnd?.('error')
          return
        }
        const data = (await response.json()) as { ok?: boolean; text?: string }
        text = (data.text ?? '').trim()
      } catch {
        handlers.onError?.('network')
        handlers.onEnd?.('error')
        return
      }
    } else {
      // No server: prefer Sarvam (Indic-tuned, far better on Hindi than a
      // generic Whisper endpoint), then fall back to Whisper.
      text =
        (isSarvamSttActive() ? await transcribeBlobSarvam(upload, lang) : null) ??
        (await transcribeBlobWhisper(upload, lang)) ??
        ''
      if (!text) {
        // A failed transcription is a service problem, not missing hardware —
        // reporting it as "no microphone" sent people hunting for a mic that
        // was working.
        handlers.onError?.('network')
        handlers.onEnd?.('error')
        return
      }
    }
    if (!text || isNonSpeechTranscript(text)) {
      handlers.onError?.('empty')
      handlers.onEnd?.('silence')
      return
    }
    handlers.onFinal?.(text)
    handlers.onEnd?.('user')
  }

  const armSilence = () => {
    if (silenceTimer !== undefined) window.clearTimeout(silenceTimer)
    silenceTimer = window.setTimeout(() => stop(), silenceMs)
  }

  const stop = () => {
    if (stopping || finished) return
    stopping = true
    try {
      recorder?.stop()
    } catch {
      void finish('user')
    }
  }

  void (async () => {
    try {
      // iOS can refuse a capture that starts moments after the previous one was
      // released. One short retry keeps a fast second turn from reporting a
      // missing microphone.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      }).catch(async () => {
        await new Promise((resolve) => setTimeout(resolve, 450))
        return navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      })
      if (stopping) {
        cleanup()
        return
      }
      recorder = new MediaRecorder(stream)
      chunks = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => void finish('user')
      recorder.start()
      handlers.onStart?.()

      // Silence detection from the live level, so the turn ends on its own.
      try {
        audioContext = new AudioContext()
        // WKWebView creates the context suspended; without resume the analyser
        // reports flat zero and every clip looks like silence.
        void audioContext.resume().catch(() => {})
        const input = audioContext.createMediaStreamSource(stream)
        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 512
        input.connect(analyser)
        const data = new Uint8Array(analyser.frequencyBinCount)
        let quietSince = Date.now()
        const tick = () => {
          if (!analyser || finished) return
          analyser.getByteTimeDomainData(data)
          let peak = 0
          for (let i = 0; i < data.length; i += 1) peak = Math.max(peak, Math.abs(data[i] - 128) / 128)
          onLevel?.(Math.min(1, peak))
          if (peak > 0.03) {
            quietSince = Date.now()
            if (!sawSpeech) speechSince = Date.now()
            sawSpeech = true
          }
          if (sawSpeech && speechSince) speechMs += 16
          if (Date.now() - quietSince > silenceMs) {
            stop()
            return
          }
          analyserFrame = requestAnimationFrame(tick)
        }
        analyserFrame = requestAnimationFrame(tick)
      } catch {
        // No silence detection; the max timer still closes the turn.
        armSilence()
      }

      maxTimer = window.setTimeout(() => stop(), maxMs)
    } catch (error) {
      cleanup()
      handlers.onError?.(mapMediaError(error))
      handlers.onEnd?.('error')
    }
  })()

  return {
    stop,
    abort: () => {
      stopping = true
      finished = true
      try {
        recorder?.stop()
      } catch {
        /* already stopped */
      }
      cleanup()
    },
  }
}
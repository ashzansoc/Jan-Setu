import { API_BASE, apiUrl } from '@/lib/api-base'
import { transcribeBlobWhisper, isWhisperSttActive } from '@/services/openrouter/stt'
import { transcribeBlobSarvam, isSarvamSttActive } from '@/services/sarvam/stt'
import { validateTranscript } from './validate'

/**
 * On-device speech recognition that works where the Web Speech API does not.
 *
 * WKWebView exposes no `SpeechRecognition`, so the mic is recorded with
 * MediaRecorder and each VAD segment is transcribed. Segments are sent as they
 * close, so the citizen sees partial text while speaking, and the final turn is
 * the joined transcript.
 *
 * The audio is 16 kHz mono; the WAV conversion below is what the speech models
 * expect and avoids a container the provider may mis-parse.
 */

let sharedContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (sharedContext) return sharedContext
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  sharedContext = new Ctor()
  return sharedContext
}

export type RecorderErrorCode = 'denied' | 'unavailable' | 'busy' | 'network' | 'empty'

export interface RecorderHandlers {
  onStart?: () => void
  /** Text for the segments completed so far — the live transcript. */
  onInterim?: (text: string) => void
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
  if (/^[\[(][^\])]*[\])]$/.test(value)) return true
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
 * True when a transcription service can answer. With a backend configured the
 * server holds the key and decides (its /api/stt returns 501 when unset); with
 * no backend we need a client-side key.
 */
export function isSttConfigured(): boolean {
  if (API_BASE) return true
  return isSarvamSttActive() || isWhisperSttActive()
}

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

/** Send one segment to the backend (preferred) or the direct provider. */
async function transcribeSegment(blob: Blob, lang: string): Promise<string | null> {
  const wav = await toWav(blob)
  const upload = wav ?? blob
  const name = wav ? 'segment.wav' : blob.type.includes('mp4') ? 'segment.m4a' : 'segment.webm'

  if (API_BASE) {
    const form = new FormData()
    form.append('file', upload, name)
    if (lang) form.append('lang', lang)
    try {
      const response = await fetch(apiUrl('/api/stt'), { method: 'POST', body: form })
      if (!response.ok) return null
      const data = (await response.json()) as { ok?: boolean; text?: unknown }
      if (!data.ok || typeof data.text !== 'string') return null
      return data.text.trim() || null
    } catch {
      return null
    }
  }

  // Local dev only: the direct keyed path. Packaged builds use the backend.
  const text = (await transcribeBlobSarvam(upload, lang)) ?? (await transcribeBlobWhisper(upload, lang))
  return text?.trim() || null
}

export function startRecorderAsr(options: {
  lang: string
  handlers: RecorderHandlers
  onLevel?: (level: number) => void
  silenceMs?: number
  maxMs?: number
}): RecorderSession {
  const { lang, handlers, onLevel, silenceMs = 3200, maxMs = 30000 } = options

  let stream: MediaStream | null = null
  let recorder: MediaRecorder | null = null
  let chunks: Blob[] = []
  let audioContext: AudioContext | null = null
  let analyserFrame = 0
  let silenceTimer: number | undefined
  let maxTimer: number | undefined
  let stopFallback: number | undefined

  let stopped = false
  let stopping = false
  let starting = false
  let sawSpeech = false
  const segments: string[] = []

  const clearTimers = () => {
    if (silenceTimer !== undefined) window.clearTimeout(silenceTimer)
    if (maxTimer !== undefined) window.clearTimeout(maxTimer)
    if (stopFallback !== undefined) window.clearTimeout(stopFallback)
    silenceTimer = undefined
    maxTimer = undefined
    stopFallback = undefined
  }

  const cleanup = () => {
    onLevel?.(0)
    clearTimers()
    if (analyserFrame) cancelAnimationFrame(analyserFrame)
    analyserFrame = 0
    stream?.getTracks().forEach((track) => track.stop())
    stream = null
    // The context is shared across turns; closing it each time is what left
    // the device with no audio session for the next capture.
    audioContext = null
  }

  const publish = () => handlers.onInterim?.(segments.join(' '))

  const finish = (reason: 'user' | 'silence' | 'error') => {
    if (stopped) return
    stopped = true
    clearTimers()
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        /* already stopped */
      }
    }
    cleanup()
    if (reason === 'error') {
      handlers.onEnd?.('error')
      return
    }
    const text = segments.join(' ').trim()
    if (text && !isNonSpeechTranscript(text)) handlers.onFinal?.(text)
    handlers.onEnd?.(reason)
  }

  const startSegment = () => {
    if (stopped || stopping || !stream || starting) return
    starting = true
    chunks = []
    sawSpeech = false
    try {
      recorder = new MediaRecorder(stream)
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => {
        void closeSegment()
      }
      recorder.start()
      starting = false
      maxTimer = window.setTimeout(() => {
        if (!stopped && recorder && recorder.state !== 'inactive') recorder.stop()
      }, maxMs)
    } catch {
      starting = false
      handlers.onError?.('unavailable')
      finish('error')
    }
  }

  const closeSegment = async (reason: 'silence' | 'max' | 'stop' = 'stop') => {
    if (stopped) return
    console.info(`[jansetu stt] segment close (${reason})`)
    clearTimers()
    const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' })
    chunks = []
    const hadSpeech = sawSpeech
    sawSpeech = false
    recorder = null

    // Silence is not sent — the model would invent words for it.
    if (!hadSpeech || blob.size < 1200) {
      if (stopping || reason === 'silence') finish('user')
      else startSegment()
      return
    }

    const primary = await transcribeSegment(blob, lang)
    let text = primary
    if (primary) {
      // Context-aware check; one re-transcribe, and the retry wins only when it
      // clears the suspicion. Both versions are kept for the comparison log.
      const result = await validateTranscript(primary, () => transcribeSegment(blob, lang))
      text = result.text
      if (result.rechecked) {
        console.info(`[jansetu stt] rechecked: ${JSON.stringify(result.original)} → ${JSON.stringify(result.text)}`)
      }
    }
    if (stopped) return
    if (text && !isNonSpeechTranscript(text)) {
      segments.push(text)
      publish()
    }
    // A silence close means the speaker is done: finish the turn so the mic
    // goes off and the text is processed. A max-length close just rolls on.
    if (stopping || reason === 'silence') finish('user')
    else startSegment()
  }

  const armSilence = () => {
    if (silenceTimer !== undefined) window.clearTimeout(silenceTimer)
    silenceTimer = window.setTimeout(() => {
      // Silence ends the turn, not just the segment: close the mic and process.
      if (recorder && recorder.state !== 'inactive') recorder.stop()
    }, silenceMs)
  }

  void (async () => {
    try {
      const constraints = {
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      }
      // The device may still be releasing the mic; retry with backoff rather
      // than surfacing "busy" on a turn that is only a moment too early.
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints)
          break
        } catch (error) {
          const name = (error as { name?: string } | null)?.name
          if (name !== 'NotReadableError' && name !== 'TrackStartError') throw error
          await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)))
        }
      }
      if (!stream) throw new Error('mic-busy')

      if (stopped) {
        cleanup()
        return
      }

      const shared = getAudioContext()
      if (shared) {
        audioContext = shared
        const source = audioContext.createMediaStreamSource(stream)
        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 512
        source.connect(analyser)
        const buffer = new Float32Array(analyser.fftSize)
        const tick = () => {
          analyser.getFloatTimeDomainData(buffer)
          let sum = 0
          for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i]
          const rms = Math.sqrt(sum / buffer.length)
          onLevel?.(Math.min(1, Math.max(0, (rms - 0.008) * 7.5)))
          if (rms > 0.012) {
            sawSpeech = true
            if (silenceTimer !== undefined) window.clearTimeout(silenceTimer)
            silenceTimer = undefined
          } else if (sawSpeech && silenceTimer === undefined && !stopped) {
            armSilence()
          }
          if (!stopped) analyserFrame = requestAnimationFrame(tick)
        }
        analyserFrame = requestAnimationFrame(tick)
      }

      handlers.onStart?.()
      console.info('[jansetu stt] mic open')
      startSegment()
    } catch (error) {
      handlers.onError?.(mapMediaError(error))
      finish('error')
    }
  })()

  return {
    stop: () => {
      if (stopped) return
      stopping = true
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop()
        } catch {
          finish('user')
        }
        // If the platform never fires onstop, do not leave the turn hanging.
        stopFallback = window.setTimeout(() => finish('user'), 2500)
      } else {
        finish('user')
      }
    },
    abort: () => {
      if (stopped) return
      stopping = true
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop()
        } catch {
          /* ignore */
        }
      }
      finish('error')
    },
  }
}
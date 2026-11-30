import { API_BASE } from '@/lib/api-base'
import type { AsrHandlers, AsrSession } from './asr'

/**
 * Realtime speech-to-text over Sarvam's streaming socket, proxied by our
 * backend (the browser cannot set the API-key header).
 *
 * Audio is captured with ScriptProcessor, resampled to 16 kHz mono linear16 and
 * sent as base64 `audio_input` frames. Transcripts arrive as
 * `transcript.partial` / `transcript.final`; the socket reconnects a few times
 * before the caller falls back to the REST segment path.
 */

const TARGET_RATE = 16000
const SEND_FRAMES = 1024

export function isStreamingSupported(): boolean {
  return (
    typeof WebSocket !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia
  )
}

function wsBase(): string {
  return API_BASE.replace(/^http/i, 'ws')
}

/** Linear-interpolation resample to 16 kHz mono. */
function downsample(input: Float32Array, fromRate: number): Float32Array {
  if (fromRate === TARGET_RATE) return input
  const ratio = fromRate / TARGET_RATE
  const length = Math.floor(input.length / ratio)
  const out = new Float32Array(length)
  for (let i = 0; i < length; i += 1) {
    const position = i * ratio
    const index = Math.floor(position)
    const fraction = position - index
    const a = input[index] ?? 0
    const b = input[index + 1] ?? a
    out[i] = a + (b - a) * fraction
  }
  return out
}

function toBase64(samples: Float32Array): string {
  const bytes = new Uint8Array(samples.length * 2)
  const view = new DataView(bytes.buffer)
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(i * 2, clamped * 0x7fff, true)
  }
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function startStreamingAsr(options: {
  lang: string
  handlers: AsrHandlers
  mode?: 'transcribe' | 'codemix'
  onLevel?: (level: number) => void
}): AsrSession {
  const { lang, handlers, mode = 'codemix', onLevel } = options

  let socket: WebSocket | null = null
  let stream: MediaStream | null = null
  let context: AudioContext | null = null
  let processor: ScriptProcessorNode | null = null
  let source: MediaStreamAudioSourceNode | null = null
  let silent: GainNode | null = null

  let stopped = false
  let finalText = ''
  let lastFinal = ''
  let lastPartial = ''
  let attempts = 0
  let reconnectTimer: number | undefined
  let buffer: number[] = []
  let peak = 0
  let clipped = false
  let quietFrames = 0
  let qualityLogged = false
  let endTimer: number | undefined

  const teardown = () => {
    if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer)
    if (endTimer !== undefined) window.clearTimeout(endTimer)
    try {
      processor?.disconnect()
      source?.disconnect()
      silent?.disconnect()
    } catch {
      /* ignore */
    }
    processor = null
    source = null
    silent = null
    stream?.getTracks().forEach((track) => track.stop())
    stream = null
    if (context) {
      void context.close().catch(() => {})
      context = null
    }
    onLevel?.(0)
  }

  const finish = (reason: 'user' | 'silence' | 'error') => {
    if (stopped) return
    stopped = true
    try {
      socket?.close()
    } catch {
      /* ignore */
    }
    socket = null
    teardown()
    if (reason === 'error') {
      handlers.onEnd?.('error')
      return
    }
    const text = (finalText || lastFinal || lastPartial).trim()
    if (text) handlers.onFinal?.(text)
    handlers.onEnd?.(reason)
  }

  const connect = () => {
    if (stopped) return
    const url = `${wsBase()}/ws/stt?mode=${mode}&lang=${encodeURIComponent(lang)}`
    socket = new WebSocket(url)

    socket.onopen = () => {
      console.info('[jansetu stt] socket open')
      attempts = 0
      handlers.onStart?.()
    }

    socket.onmessage = (event) => {
      let payload: { event?: string; transcript?: string; text?: string; message?: string }
      try {
        payload = JSON.parse(String(event.data))
      } catch {
        return
      }
      if (payload.event === 'transcript.partial') {
        console.info('[jansetu stt] partial')
        const text = payload.transcript ?? payload.text ?? ''
        if (text) {
          lastPartial = text
          handlers.onInterim?.(text)
        }
        return
      }
      if (payload.event === 'transcript.final') {
        console.info('[jansetu stt] final')
        const text = payload.transcript ?? payload.text ?? ''
        if (!text || text === lastFinal) return
        lastFinal = text
        finalText = text
        handlers.onFinal?.(text)
        if (endTimer !== undefined) window.clearTimeout(endTimer)
        endTimer = window.setTimeout(() => finish('user'), 700)
        return
      }
      if (payload.event === 'vad.speech_start') {
        if (endTimer !== undefined) window.clearTimeout(endTimer)
        endTimer = undefined
        return
      }
      if (payload.event === 'vad.speech_end') {
        // The speaker paused: give the final transcript a moment, then close the
        // mic and process instead of listening to room noise.
        if (endTimer !== undefined) window.clearTimeout(endTimer)
        endTimer = window.setTimeout(() => finish('user'), 1800)
        return
      }
      if (payload.event === 'error') {
        handlers.onError?.('network')
        finish('error')
      }
    }

    socket.onerror = () => {
      // onclose follows; reconnection is handled there.
    }

    socket.onclose = () => {
      socket = null
      if (stopped) return
      if (attempts < 3) {
        attempts += 1
        reconnectTimer = window.setTimeout(connect, 400 * attempts)
        return
      }
      handlers.onError?.('network')
      finish('error')
    }
  }

  void (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: TARGET_RATE,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) throw new Error('no-audio-context')
      context = new Ctor()
      source = context.createMediaStreamSource(stream)
      processor = context.createScriptProcessor(4096, 1, 1)
      silent = context.createGain()
      silent.gain.value = 0

      processor.onaudioprocess = (event) => {
        if (stopped) return
        const input = event.inputBuffer.getChannelData(0)
        let sum = 0
        for (let i = 0; i < input.length; i += 1) {
          sum += input[i] * input[i]
          const magnitude = Math.abs(input[i])
          if (magnitude > peak) peak = magnitude
          if (magnitude >= 0.98) clipped = true
        }
        const rms = Math.sqrt(sum / input.length)
        if (rms < 0.01) quietFrames += 1
        onLevel?.(Math.min(1, rms * 8))

        // Report the real capture quality once per session (P4): clipping,
        // near-silence, and the actual sample rate we resampled from.
        if (!qualityLogged && event.inputBuffer.length > 0) {
          qualityLogged = true
          const rate = context?.sampleRate ?? 0
          console.info(
            `[jansetu audio] rate=${rate}Hz peak=${peak.toFixed(2)} clipped=${clipped} quiet=${quietFrames > 40}`,
          )
        }

        const resampled = downsample(input, context?.sampleRate ?? TARGET_RATE)
        for (let i = 0; i < resampled.length; i += 1) buffer.push(resampled[i])
        while (buffer.length >= SEND_FRAMES) {
          const frame = new Float32Array(buffer.splice(0, SEND_FRAMES))
          if (socket?.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ event: 'audio_input', audio: toBase64(frame) }))
          }
        }
      }

      source.connect(processor)
      processor.connect(silent)
      silent.connect(context.destination)

      connect()
    } catch (error) {
      const name = (error as { name?: string } | null)?.name
      handlers.onError?.(name === 'NotAllowedError' ? 'denied' : 'unavailable')
      finish('error')
    }
  })()

  return {
    stop: () => {
      if (stopped) return
      try {
        if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ event: 'end' }))
      } catch {
        /* ignore */
      }
      finish('user')
    },
    abort: () => finish('error'),
  }
}
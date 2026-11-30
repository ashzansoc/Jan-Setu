/**
 * Server-side bridge to Sarvam's Realtime Streaming API.
 *
 * The browser cannot set the `api-subscription-key` header on a WebSocket, so
 * the app connects to this process over `/ws/stt` and this module holds the key
 * and forwards frames both ways. Nothing secret is sent to the client.
 */
import WebSocket from 'ws'
import { KEYTERMS } from './keyterms.js'

const UPSTREAM = 'wss://api.sarvam.ai/speech-to-text-realtime/ws'

const apiKey = () => process.env.SARVAM_API_KEY?.trim() ?? ''
const model = () => process.env.SARVAM_MODEL?.trim() || 'saaras:v4'

export function isSarvamStreamConfigured(): boolean {
  return apiKey().length > 0
}

/**
 * Relay one client socket to Sarvam.
 *
 * `mode` is 'transcribe' (Devanagari) or 'codemix' (Hindi in Devanagari with
 * English words in Latin script) — the caller benchmarks both.
 */
export function bridgeStream(client: WebSocket, mode = 'codemix'): void {
  if (!apiKey()) {
    client.send(JSON.stringify({ event: 'error', code: 'not-configured', is_fatal: true, message: 'SARVAM_API_KEY is not set' }))
    client.close()
    return
  }

  const url = new URL(UPSTREAM)
  url.searchParams.set('language_code', 'hi-IN')
  url.searchParams.set('model', model())
  url.searchParams.set('encoding', 'linear16')
  url.searchParams.set('sample_rate', '16000')
  url.searchParams.set('stream_type', 'balanced')
  url.searchParams.set('mode', mode === 'transcribe' ? 'transcribe' : 'codemix')
  url.searchParams.set('keyterms', JSON.stringify(KEYTERMS))

  const upstream = new WebSocket(url, { headers: { 'api-subscription-key': apiKey() } })

  let closed = false
  const shutdown = () => {
    if (closed) return
    closed = true
    try {
      upstream.close()
    } catch {
      /* ignore */
    }
    try {
      client.close()
    } catch {
      /* ignore */
    }
  }

  const connectTimeout = setTimeout(() => {
    if (upstream.readyState !== WebSocket.OPEN) {
      client.send(JSON.stringify({ event: 'error', code: 'upstream-timeout', is_fatal: false, message: 'speech service did not respond' }))
      shutdown()
    }
  }, 10000)

  upstream.on('open', () => clearTimeout(connectTimeout))
  upstream.on('message', (data) => {
    if (client.readyState === WebSocket.OPEN) client.send(data.toString())
  })
  upstream.on('close', shutdown)
  upstream.on('error', (error) => {
    clearTimeout(connectTimeout)
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ event: 'error', code: 'upstream-error', is_fatal: false, message: error.message.slice(0, 120) }))
    }
    shutdown()
  })

  client.on('message', (data) => {
    if (upstream.readyState === WebSocket.OPEN) upstream.send(data.toString())
  })
  client.on('close', shutdown)
  client.on('error', shutdown)
}
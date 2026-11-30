/**
 * Load test for the realtime STT socket.
 *
 * Opens N concurrent WebSockets to /ws/stt, streams the reference clip to each,
 * and reports connect success, time to first partial, finals, errors and the
 * server's CPU/memory before and after.
 *
 * Usage: node scripts/stt-load.mjs --users 25 --seconds 20 [--api http://127.0.0.1:8787]
 */
import { readFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import WebSocket from 'ws'

const args = process.argv.slice(2)
const arg = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const USERS = Number(arg('--users', '10'))
const SECONDS = Number(arg('--seconds', '20'))
const API = arg('--api', 'http://127.0.0.1:8787')
const CLIP = process.argv[2]?.endsWith('.wav') ? process.argv[2] : 'tests/audio/hi-000.wav'

const pct = (values, p) => {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]
}

function serverStats() {
  try {
    const pid = execSync('lsof -ti :8787 | head -1').toString().trim()
    if (!pid) return null
    const out = execSync(`ps -o %cpu=,%mem= -p ${pid}`).toString().trim().split(/\s+/)
    return { pid, cpu: Number(out[0]), mem: Number(out[1]) }
  } catch {
    return null
  }
}

async function runClient(samples, started) {
  return new Promise((resolve) => {
    const result = { connected: false, firstPartial: null, finals: 0, errors: 0 }
    const ws = new WebSocket(`${API.replace(/^http/i, 'ws')}/ws/stt?mode=codemix`)
    const timer = setTimeout(() => {
      try { ws.close() } catch {}
      resolve(result)
    }, SECONDS * 1000)

    ws.on('open', async () => {
      result.connected = true
      let offset = 0
      const tick = () => {
        if (offset >= samples.length || ws.readyState !== WebSocket.OPEN) return
        const chunk = samples.subarray(offset, offset + 1024)
        const bytes = Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength)
        ws.send(JSON.stringify({ event: 'audio_input', audio: bytes.toString('base64') }))
        offset += 1024
        setTimeout(tick, 55)
      }
      tick()
    })
    ws.on('message', (data) => {
      let p
      try { p = JSON.parse(data.toString()) } catch { return }
      if (p.event === 'transcript.partial' && result.firstPartial === null) {
        result.firstPartial = performance.now() - started
      }
      if (p.event === 'transcript.final') result.finals += 1
      if (p.event === 'error') result.errors += 1
    })
    ws.on('error', () => { result.errors += 1 })
    ws.on('close', () => { clearTimeout(timer); resolve(result) })
  })
}

async function main() {
  const buf = await readFile(CLIP)
  const samples = new Int16Array(buf.buffer.slice(buf.byteOffset + 44, buf.byteOffset + buf.length))

  const before = serverStats()
  const started = performance.now()
  const clients = await Promise.all(Array.from({ length: USERS }, () => runClient(samples, started)))
  const after = serverStats()

  const firsts = clients.map((c) => c.firstPartial).filter((v) => v != null)
  const report = {
    users: USERS,
    seconds: SECONDS,
    connected: clients.filter((c) => c.connected).length,
    finals: clients.reduce((s, c) => s + c.finals, 0),
    errors: clients.reduce((s, c) => s + c.errors, 0),
    firstPartialP50: Math.round(pct(firsts, 50)),
    firstPartialP95: Math.round(pct(firsts, 95)),
    serverBefore: before,
    serverAfter: after,
  }
  console.log(JSON.stringify(report, null, 2))
}

main().catch((e) => { console.error(e.message); process.exit(1) })
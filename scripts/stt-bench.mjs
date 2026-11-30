/**
 * Three-way STT benchmark: Whisper (OpenRouter), Sarvam REST, Sarvam streaming.
 *
 * Reads tests/audio/manifest.csv (file,reference) and, for every clip, calls
 * each provider, measuring:
 *   - WER, CER, sentence exact-match, critical-word accuracy
 *   - time to first partial (streaming only)
 *   - time to final transcript, p50/p95
 *
 * Usage:
 *   node scripts/stt-bench.mjs [--limit N] [--api http://127.0.0.1:8787]
 *                              [--providers whisper,rest,stream]
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import WebSocket from 'ws'

const args = process.argv.slice(2)
const arg = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const LIMIT = Number(arg('--limit', '0')) || 0
const API = arg('--api', process.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8787')
const PROVIDERS = (arg('--providers', 'whisper,rest,stream')).split(',')
const DIR = join(process.cwd(), 'tests', 'audio')
const OUT = join(process.cwd(), 'reports', 'stt-bench.json')

const CRITICAL = ['mereko', 'sun', 'samajh', 'bijli', 'naali', 'shikayat', 'paani', 'kachra']

const norm = (t) =>
  t.toLowerCase().replace(/[।.,!?;:"'“”‘’()\-–—]/g, ' ').replace(/\s+/g, ' ').trim()

function levenshtein(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    let last = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j += 1) {
      const temp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1))
      last = temp
    }
  }
  return prev[b.length]
}

const wer = (ref, hyp) => {
  const r = norm(ref).split(' ').filter(Boolean)
  const h = norm(hyp).split(' ').filter(Boolean)
  return r.length ? levenshtein(r, h) / r.length : h.length ? 1 : 0
}
const cer = (ref, hyp) => {
  const r = norm(ref).replace(/\s/g, '')
  const h = norm(hyp).replace(/\s/g, '')
  return r.length ? levenshtein(r, h) / r.length : h.length ? 1 : 0
}
const exact = (ref, hyp) => (norm(ref) === norm(hyp) ? 1 : 0)
function critical(ref, hyp) {
  const r = norm(ref).split(' ').filter(Boolean)
  const h = new Set(norm(hyp).split(' ').filter(Boolean))
  const targets = r.filter((t) => CRITICAL.includes(t))
  return targets.length ? targets.filter((t) => h.has(t)).length / targets.length : 1
}

function pct(values, p) {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]
}

async function rest(file, provider) {
  const form = new FormData()
  form.append('file', new Blob([await readFile(file)]), file.split('/').pop())
  form.append('lang', 'hi-IN')
  const started = performance.now()
  const res = await fetch(`${API}/api/stt`, { method: 'POST', body: form })
  const ms = performance.now() - started
  if (!res.ok) throw new Error(`${provider} ${res.status}`)
  const data = await res.json()
  return { text: data.text ?? '', ms, firstPartial: null }
}

async function whisper(file) {
  const form = new FormData()
  form.append('file', new Blob([await readFile(file)]), 'clip.wav')
  form.append('model', 'openai/whisper-large-v3')
  form.append('language', 'hi')
  const key = process.env.VITE_OPENROUTER_API_KEY ?? ''
  const started = performance.now()
  const res = await fetch('https://openrouter.ai/api/v1/audio/transcriptions', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}` },
    body: form,
  })
  const ms = performance.now() - started
  if (!res.ok) throw new Error(`whisper ${res.status}`)
  const data = await res.json()
  return { text: data.text ?? '', ms, firstPartial: null }
}

function stream(file) {
  return new Promise((resolve, reject) => {
    const started = performance.now()
    let firstPartial = null
    let final = ''
    let last = ''
    const ws = new WebSocket(`${API.replace(/^http/i, 'ws')}/ws/stt?mode=codemix`)
    const timer = setTimeout(() => {
      try { ws.close() } catch {}
      reject(new Error('stream timeout'))
    }, 30000)

    ws.on('open', async () => {
      const buf = await readFile(file)
      // WAV (44-byte header) → Int16 samples; the bench clips are 16 kHz mono.
      const samples = new Int16Array(buf.buffer.slice(buf.byteOffset + 44, buf.byteOffset + buf.length))
      let offset = 0
      const tick = () => {
        if (offset >= samples.length) {
          setTimeout(() => ws.send(JSON.stringify({ event: 'end' })), 300)
          return
        }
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
      if (p.event === 'transcript.partial') {
        if (firstPartial === null) firstPartial = performance.now() - started
        last = p.transcript ?? p.text ?? ''
      }
      if (p.event === 'transcript.final') {
        const text = p.transcript ?? p.text ?? ''
        if (text && text !== final) {
          final = text
          // Sarvam keeps the socket open; finish shortly after the final.
          setTimeout(() => { try { ws.close() } catch {} }, 600)
        }
      }
      if (p.event === 'error') {
        clearTimeout(timer)
        ws.close()
        reject(new Error(p.message ?? 'stream error'))
      }
    })
    ws.on('close', () => {
      clearTimeout(timer)
      resolve({ text: final || last, ms: performance.now() - started, firstPartial })
    })
    ws.on('error', (e) => {
      clearTimeout(timer)
      reject(e)
    })
  })
}

async function main() {
  const manifest = (await readFile(join(DIR, 'manifest.csv'), 'utf8'))
    .split('\n').slice(1).filter(Boolean).map((line) => {
      const i = line.indexOf(',')
      return { file: line.slice(0, i), reference: line.slice(i + 1).replace(/^"|"$/g, '').replace(/""/g, '"') }
    })
  const rows = LIMIT ? manifest.slice(0, LIMIT) : manifest
  const report = { api: API, providers: PROVIDERS, clips: rows.length, results: {} }

  for (const provider of PROVIDERS) {
    const items = []
    for (const row of rows) {
      try {
        const out = provider === 'whisper' ? await whisper(join(DIR, row.file)) : provider === 'stream' ? await stream(join(DIR, row.file)) : await rest(join(DIR, row.file), 'rest')
        items.push({ file: row.file, reference: row.reference, hypothesis: out.text, ms: out.ms, firstPartial: out.firstPartial, wer: wer(row.reference, out.text), cer: cer(row.reference, out.text), exact: exact(row.reference, out.text), critical: critical(row.reference, out.text) })
      } catch (error) {
        items.push({ file: row.file, reference: row.reference, hypothesis: '', ms: 0, firstPartial: null, wer: 1, cer: 1, exact: 0, critical: 0, error: error.message })
        if (process.env.VERBOSE) console.error(provider, row.file, error.message)
      }
    }
    const avg = (k) => items.reduce((s, i) => s + (i[k] ?? 0), 0) / (items.length || 1)
    const lat = items.map((i) => i.ms).filter((v) => v > 0)
    const firsts = items.map((i) => i.firstPartial).filter((v) => v != null)
    report.results[provider] = {
      clips: items.length,
      wer: +avg('wer').toFixed(4),
      cer: +avg('cer').toFixed(4),
      exactMatch: +avg('exact').toFixed(4),
      criticalWord: +avg('critical').toFixed(4),
      latencyP50: Math.round(pct(lat, 50)),
      latencyP95: Math.round(pct(lat, 95)),
      firstPartialP50: firsts.length ? Math.round(pct(firsts, 50)) : null,
    }
  }

  await mkdir(join(process.cwd(), 'reports'), { recursive: true })
  await writeFile(OUT, JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report.results, null, 2))
}

main().catch((e) => { console.error(e.message); process.exit(1) })
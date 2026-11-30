/**
 * Measure Sarvam Saaras v4 transcription quality and latency.
 *
 * Reads tests/audio/manifest.csv (file,reference), posts each clip to the
 * backend's /api/stt (or Sarvam directly when no backend is set), then reports
 * Word Error Rate, unigram semantic accuracy, and p50/p95 latency.
 *
 * Usage: node scripts/stt-eval.mjs [--limit N] [--api http://127.0.0.1:8787]
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const args = process.argv.slice(2)
const limit = Number(args[args.indexOf('--limit') + 1] ?? 0) || 0
const apiArg = args[args.indexOf('--api') + 1]
const API = apiArg ?? process.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8787'
const MODE = args[args.indexOf('--mode') + 1] ?? 'transcribe'
const DIR = join(process.cwd(), 'tests', 'audio')
const REPORT = join(process.cwd(), 'reports', 'stt-eval.json')

/** Lowercase, strip punctuation/marks, collapse spaces. */
function normalise(text) {
  return text
    .toLowerCase()
    .replace(/[।.,!?;:"'“”‘’()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function levenshtein(a, b) {
  const prev = new Array(b.length + 1).fill(0).map((_, i) => i)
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

function wer(reference, hypothesis) {
  const ref = normalise(reference).split(' ').filter(Boolean)
  const hyp = normalise(hypothesis).split(' ').filter(Boolean)
  if (!ref.length) return hyp.length ? 1 : 0
  return levenshtein(ref, hyp) / ref.length
}

function semanticAccuracy(reference, hypothesis) {
  const ref = normalise(reference).split(' ').filter(Boolean)
  const hyp = new Set(normalise(hypothesis).split(' ').filter(Boolean))
  if (!ref.length) return 0
  const hits = ref.filter((token) => hyp.has(token)).length
  return hits / ref.length
}

function cer(reference, hypothesis) {
  const ref = normalise(reference).replace(/\s/g, '')
  const hyp = normalise(hypothesis).replace(/\s/g, '')
  if (!ref.length) return hyp.length ? 1 : 0
  return levenshtein(ref, hyp) / ref.length
}

function exactMatch(reference, hypothesis) {
  return normalise(reference) === normalise(hypothesis) ? 1 : 0
}

/** Share of a curated confusable-word list that came out right. */
const CRITICAL = ['mereko', 'sun', 'samajh', 'bijli', 'naali', 'shikayat', 'paani', 'kachra']
function criticalAccuracy(reference, hypothesis) {
  const ref = normalise(reference).split(' ').filter(Boolean)
  const hyp = new Set(normalise(hypothesis).split(' ').filter(Boolean))
  const targets = ref.filter((token) => CRITICAL.includes(token))
  if (!targets.length) return 1
  return targets.filter((token) => hyp.has(token)).length / targets.length
}

function percentile(values, p) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]
}

async function transcribe(file, lang, mode) {
  const form = new FormData()
  form.append('file', new Blob([await readFile(file)]), file.split('/').pop())
  form.append('lang', lang)
  form.append('mode', mode)
  const started = performance.now()
  const response = await fetch(`${API}/api/stt`, { method: 'POST', body: form })
  const elapsed = performance.now() - started
  if (!response.ok) throw new Error(`stt ${response.status}`)
  const data = await response.json()
  return { text: data.text ?? '', ms: elapsed }
}

async function main() {
  const manifest = (await readFile(join(DIR, 'manifest.csv'), 'utf8'))
    .split('\n')
    .slice(1)
    .filter(Boolean)
    .map((line) => {
      const comma = line.indexOf(',')
      return { file: line.slice(0, comma), reference: line.slice(comma + 1).replace(/^"|"$/g, '').replace(/""/g, '"') }
    })

  const rows = limit ? manifest.slice(0, limit) : manifest
  const results = []
  for (const row of rows) {
    try {
      const { text, ms } = await transcribe(join(DIR, row.file), 'hi-IN', MODE)
      results.push({ file: row.file, reference: row.reference, hypothesis: text, ms, wer: wer(row.reference, text), cer: cer(row.reference, text), exact: exactMatch(row.reference, text), critical: criticalAccuracy(row.reference, text), semantic: semanticAccuracy(row.reference, text) })
    } catch (error) {
      results.push({ file: row.file, reference: row.reference, hypothesis: '', ms: 0, wer: 1, semantic: 0, error: error.message })
    }
  }

  const avgWer = results.reduce((sum, r) => sum + r.wer, 0) / (results.length || 1)
  const avgSemantic = results.reduce((sum, r) => sum + r.semantic, 0) / (results.length || 1)
  const latencies = results.map((r) => r.ms).filter((ms) => ms > 0)
  const avg = (key) => results.reduce((sum, r) => sum + (r[key] ?? 0), 0) / (results.length || 1)
  const summary = {
    clips: results.length,
    mode: MODE,
    cer: Number(avg('cer').toFixed(4)),
    exactMatch: Number(avg('exact').toFixed(4)),
    criticalWordAccuracy: Number(avg('critical').toFixed(4)),
    wer: Number(avgWer.toFixed(4)),
    semanticAccuracy: Number(avgSemantic.toFixed(4)),
    latencyMs: { p50: Math.round(percentile(latencies, 50)), p95: Math.round(percentile(latencies, 95)) },
    api: API,
  }

  await mkdir(join(process.cwd(), 'reports'), { recursive: true })
  await writeFile(REPORT, JSON.stringify({ summary, results }, null, 2))
  console.log(JSON.stringify(summary, null, 2))
  if (summary.wer > 0.35) {
    console.error(`WER ${summary.wer} exceeds the 0.35 gate`)
    process.exit(1)
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
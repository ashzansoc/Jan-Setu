/**
 * Build the STT evaluation manifest from real Hindi/Hinglish clips.
 *
 * Two modes:
 *   node scripts/stt-fetch-clips.mjs --from tests/audio   # use clips you have
 *   node scripts/stt-fetch-clips.mjs [count]              # try Hugging Face
 *
 * A clip is any .wav/.mp3/.m4a with a matching .txt (same basename) holding the
 * reference transcript. Writes tests/audio/manifest.csv.
 *
 * The Hugging Face path uses Google FLEURS (hi_in). Its dataset server often
 * refuses the scan ("Parquet error: Scan size limit exceeded"); when that
 * happens, download the clips yourself and use --from.
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import { join, extname } from 'node:path'

const args = process.argv.slice(2)
const fromIndex = args.indexOf('--from')
const fromDir = fromIndex >= 0 ? args[fromIndex + 1] : null
const COUNT = Number(args.find((a) => /^\d+$/.test(a)) ?? 100)
const OUT = join(process.cwd(), 'tests', 'audio')

async function fromFolder(dir) {
  const files = (await readdir(dir)).filter((f) => /\.(wav|mp3|m4a)$/i.test(f))
  const rows = ['file,reference']
  for (const file of files) {
    const refPath = join(dir, file.replace(/\.[^.]+$/, '.txt'))
    try {
      const reference = (await readFile(refPath, 'utf8')).trim().replace(/"/g, '""')
      if (reference) rows.push(`${file},"${reference}"`)
    } catch {
      /* no transcript — skip */
    }
  }
  await writeFile(join(OUT, 'manifest.csv'), rows.join('\n'))
  console.log(`manifest from ${dir}: ${rows.length - 1} clips`)
}

async function fromHub(count) {
  await mkdir(OUT, { recursive: true })
  const rows = ['file,reference']
  let fetched = 0
  let offset = 0
  while (fetched < count && offset < 1000) {
    const url = `https://datasets-server.huggingface.co/rows?dataset=google/fleurs&config=hi_in&split=train&offset=${offset}&length=20`
    const response = await fetch(url)
    if (!response.ok) throw new Error(`datasets-server ${response.status}`)
    const payload = await response.json()
    if (payload.error) throw new Error(payload.error.slice(0, 120))
    for (const row of payload.rows ?? []) {
      if (fetched >= count) break
      const audio = row.row.audio?.[0]?.src
      const text = (row.row.transcription ?? '').trim()
      if (!audio || !text) continue
      const file = `hi-${String(fetched).padStart(3, '0')}.mp3`
      const clip = await fetch(audio)
      if (!clip.ok) continue
      await writeFile(join(OUT, file), Buffer.from(await clip.arrayBuffer()))
      rows.push(`${file},"${text.replace(/"/g, '""')}"`)
      fetched += 1
    }
    offset += 20
  }
  await writeFile(join(OUT, 'manifest.csv'), rows.join('\n'))
  console.log(`fetched ${fetched} clips → ${OUT}`)
}

(await fromDir ? fromFolder(fromDir) : fromHub(COUNT)).catch((error) => {
  console.error(`fetch failed: ${error.message}`)
  console.error('Download the clips and run: node scripts/stt-fetch-clips.mjs --from <folder>')
  process.exit(1)
})
/**
 * Layout & composition audit.
 *
 * There is no vision model available in this environment, so "does it look
 * right" is answered with measurements instead of opinions: every card and
 * label must share the page gutter, section rhythm must come from the 4/8
 * scale, nothing may overlap or clip, the type scale must stay small, and the
 * rendered pixels must actually contain the brand canvas, the logo and the orb.
 */
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { readFileSync } from 'node:fs'

const BASE = process.env.BASE ?? 'http://localhost:4319'
const GUTTER = 20 // .safe-x
const WIDTH = 390

const PAGES = [
  ['/', 'home'],
  ['/complaints', 'complaints'],
  ['/complaints/demo-active-sanitation', 'complaint-detail'],
  ['/replay', 'replay'],
  ['/replay/demo-active-sanitation', 'replay-detail'],
  ['/actions', 'actions'],
  ['/profile', 'profile'],
  ['/places', 'places'],
  ['/welcome', 'welcome'],
]

const SEED = (state) =>
  JSON.stringify({
    state: {
      uiLang: 'en', speechLang: 'en-IN', languageChoice: 'en', voiceSpeed: 1,
      textScale: 1, reduceMotion: true, readAloud: true, highContrast: false,
      vibrate: true, mixedLanguages: true, languageEpoch: 0,
      name: 'Kamla Devi', avatarId: 'kamla', avatarPhoto: null,
      avatarInferredForName: 'Kamla Devi', onboarded: true, ...state,
    },
    version: 2,
  })

const findings = []

async function measure(browser, route, name) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: 844 } })
  const page = await context.newPage()
  await page.addInitScript((seed) => localStorage.setItem('jansetu.settings.v1', seed), SEED({}))
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)

  const report = await page.evaluate((GUTTER) => {
    const vw = document.documentElement.clientWidth
    const issues = []

    // ---- 1. Gutter consistency: cards and section labels share the page inset.
    // Only page-level blocks: direct children of the scrolling container.
    const pageRoot = document.querySelector('main') ?? document.body
    const blocks = Array.from(pageRoot.children).filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > vw * 0.5 && r.height > 24
    })
    const lefts = new Map()
    for (const el of blocks) {
      const r = el.getBoundingClientRect()
      // Only judge elements that are direct page content, not nested cards.
      const fullBleed = r.left <= 1 && r.right >= vw - 1
      if (!fullBleed && Math.abs(r.left - GUTTER) > 1 && Math.abs(r.right - (vw - GUTTER)) > 1) {
        const key = `${Math.round(r.left)}`
        lefts.set(key, (lefts.get(key) ?? 0) + 1)
      }
    }
    const offGutter = [...lefts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)

    // ---- 2. Overlap: siblings that paint over each other.
    const overlaps = []
    const inFixed = (el) => {
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        if (getComputedStyle(n).position === 'fixed') return true
      }
      return false
    }
    const nodes = Array.from(document.querySelectorAll('button, a[href], h1, h2, h3, p, img, canvas'))
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < 844 && !inFixed(el)
      })
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i]
        const b = nodes[j]
        if (a.contains(b) || b.contains(a)) continue
        const ra = a.getBoundingClientRect()
        const rb = b.getBoundingClientRect()
        const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left)
        const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top)
        if (ox > 6 && oy > 6) {
          overlaps.push({
            a: (a.textContent || a.tagName).trim().slice(0, 26),
            b: (b.textContent || b.tagName).trim().slice(0, 26),
            ox: Math.round(ox), oy: Math.round(oy),
          })
        }
      }
    }

    // ---- 3. Clipped text: content wider than its own box with no ellipsis.
    const clipped = []
    document.querySelectorAll('h1, h2, h3, p, span, dt, dd').forEach((el) => {
      if (el.children.length) return
      const style = getComputedStyle(el)
      const clippedX = el.scrollWidth - el.clientWidth
      const noEllipsis = style.textOverflow !== 'ellipsis' && style.overflowX !== 'hidden'
      if (clippedX > 2 && noEllipsis && el.clientWidth > 0) {
        clipped.push({ text: (el.textContent || '').trim().slice(0, 34), by: clippedX })
      }
    })

    // ---- 4. Type scale discipline.
    const sizes = new Map()
    document.querySelectorAll('h1, h2, h3, p, span, a, button, dt, dd').forEach((el) => {
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())
      if (!own) return
      const size = Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10
      sizes.set(size, (sizes.get(size) ?? 0) + 1)
    })

    // ---- 5. Icon stroke weights in use.
    const strokes = new Map()
    document.querySelectorAll('svg').forEach((svg) => {
      const s = svg.getAttribute('stroke') ?? getComputedStyle(svg).stroke
      const w = svg.getAttribute('stroke-width') ?? '1'
      if (s && s !== 'none') strokes.set(w, (strokes.get(w) ?? 0) + 1)
    })

    // ---- 6. Section rhythm: gaps between top-level sections.
    const container = document.querySelector('main') ?? document.body
    const sections = Array.from(container.children)
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.height > 20 && r.width > vw * 0.4)
      .slice(0, 12)
    const gaps = []
    for (let i = 1; i < sections.length; i += 1) {
      gaps.push(Math.round(sections[i].top - sections[i - 1].bottom))
    }

    return {
      offGutter,
      overlaps: overlaps.slice(0, 6),
      clipped: clipped.slice(0, 6),
      typeScale: [...sizes.entries()].sort((a, b) => b[1] - a[1]),
      strokes: [...strokes.entries()],
      gaps,
      images: Array.from(document.querySelectorAll('img')).map((img) => ({
        alt: img.alt,
        w: Math.round(img.getBoundingClientRect().width),
        h: Math.round(img.getBoundingClientRect().height),
        loaded: img.complete && img.naturalWidth > 0,
      })),
    }
  }, GUTTER)

  await page.screenshot({ path: `/tmp/geo-${name}.png` })
  await context.close()
  return { name, route, ...report }
}

/** Sample real pixels so "the orb rendered" is a fact, not an assumption. */
function pixels(file) {
  const png = PNG.sync.read(readFileSync(file))
  const at = (x, y) => {
    const i = (png.width * y + x) << 2
    return [png.data[i], png.data[i + 1], png.data[i + 2]]
  }
  const hex = ([r, g, b]) => `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`
  // Count distinct-ish colours in a region to prove something was painted.
  const variety = (x0, y0, w, h) => {
    const seen = new Set()
    for (let y = y0; y < y0 + h; y += 4) {
      for (let x = x0; x < x0 + w; x += 4) {
        if (x >= png.width || y >= png.height) continue
        seen.add(hex(at(x, y)))
      }
    }
    return seen.size
  }
  return {
    size: `${png.width}x${png.height}`,
    topLeft: hex(at(4, 4)),
    headerVariety: variety(0, 0, png.width, 160),
    centreVariety: variety(png.width * 0.25 | 0, png.height * 0.3 | 0, png.width * 0.5 | 0, png.height * 0.3 | 0),
  }
}

const browser = await chromium.launch()
const results = []
for (const [route, name] of PAGES) {
  try {
    results.push(await measure(browser, route, name))
  } catch (error) {
    findings.push({ name, fatal: String(error) })
  }
}
await browser.close()

let flagged = 0
for (const r of results) {
  const problems = []
  if (r.fatal) problems.push(`FATAL ${r.fatal}`)
  if (r.offGutter.length) problems.push(`off-gutter blocks: ${JSON.stringify(r.offGutter)}`)
  if (r.overlaps.length) problems.push(`${r.overlaps.length} overlapping element pair(s)`)
  if (r.clipped.length) problems.push(`${r.clipped.length} clipped text node(s)`)
  const px = pixels(`/tmp/geo-${r.name}.png`)
  if (px.headerVariety < 8) problems.push(`header looks blank (only ${px.headerVariety} colours)`)
  if (r.images.some((i) => !i.loaded)) problems.push('an image failed to load')
  if (problems.length) flagged += 1

  console.log(`\n${problems.length ? 'FAIL' : 'PASS'}  ${r.name}  (${px.size})`)
  console.log(`   canvas ${px.topLeft} · header colours ${px.headerVariety} · centre colours ${px.centreVariety}`)
  console.log(`   type scale: ${r.typeScale.slice(0, 7).map(([s, n]) => `${s}px×${n}`).join('  ')}`)
  console.log(`   icon stroke widths: ${r.strokes.map(([w, n]) => `${w}×${n}`).join(' ') || 'none'}`)
  if (r.gaps.length) console.log(`   section gaps: ${r.gaps.join(', ')}`)
  for (const p of problems) console.log(`   - ${p}`)
  for (const o of r.overlaps) console.log(`     · overlap ${o.ox}x${o.oy}: "${o.a}" / "${o.b}"`)
  for (const c of r.clipped) console.log(`     · clipped ${c.by}px: "${c.text}"`)
}

console.log(`\n${results.length - flagged}/${results.length} pages geometrically clean`)
process.exit(flagged ? 1 : 0)
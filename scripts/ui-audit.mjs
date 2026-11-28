/**
 * UI acceptance audit for the revamped JANSETU build.
 *
 * Checks the things that are objectively measurable in a browser: horizontal
 * overflow, touch-target size, text contrast on the real composited backdrop,
 * and that every route still renders. Run against `vite preview`.
 */
import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://localhost:4319'
const VIEWPORT = { width: 375, height: 812 } // small phone, iPhone SE/13 mini class

const ROUTES = [
  '/welcome',
  '/',
  '/complaints',
  '/replay',
  '/actions',
  '/profile',
  '/places',
  '/filing',
  '/portal-login',
  // Deep screens that only render with a record in the store.
  '/complaints/demo-active-sanitation',
  '/replay/demo-active-sanitation',
  '/complaints/demo-resolved-streetlight',
  '/replay/demo-resolved-streetlight',
  '/complaints/does-not-exist',
  '/understand',
  '/preview',
]

/** Text scale + contrast are user settings, so they need their own pass. */
const VARIANTS = [
  { name: 'default', textScale: 1, highContrast: false },
  { name: 'large-text', textScale: 1.3, highContrast: false },
  { name: 'high-contrast', textScale: 1, highContrast: true },
]

function parseColor(value) {
  const match = value.match(/rgba?\(([^)]+)\)/)
  if (!match) return null
  const parts = match[1].split(/[,\s/]+/).filter(Boolean).map(Number)
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 }
}

function relativeLuminance({ r, g, b }) {
  const channel = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg)
  const l2 = relativeLuminance(bg)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

/** Walk up for the first ancestor that actually paints a background. */
const OPAQUE_BACKDROP = `(() => {
  const el = document.elementFromPoint(0, 0)
  return el
})()`

const results = []

async function auditRoute(browser, route, variant) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 3 })
  const page = await context.newPage()

  // Seed an onboarded citizen with one complaint so list screens have content.
  await page.addInitScript((v) => {
    localStorage.setItem(
      'jansetu.settings.v1',
      JSON.stringify({
        state: {
          uiLang: 'en',
          speechLang: 'en-IN',
          languageChoice: 'en',
          voiceSpeed: 1,
          textScale: v.textScale,
          reduceMotion: true,
          readAloud: true,
          highContrast: v.highContrast,
          vibrate: true,
          mixedLanguages: true,
          languageEpoch: 0,
          name: 'Kamla Devi',
          avatarId: 'kamla',
          avatarPhoto: null,
          avatarInferredForName: 'Kamla Devi',
          onboarded: true,
        },
        version: 2,
      }),
    )
  }, variant)

  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))

  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)

  const report = await page.evaluate(
    ({ parse, VIEWPORT_WIDTH }) => {
      const parseColor = new Function('value', `return (${parse})(value)`)
      const doc = document.documentElement

      // ---- horizontal overflow ----
      const overflow = doc.scrollWidth - VIEWPORT_WIDTH

      // ---- touch targets ----
      const interactive = Array.from(
        document.querySelectorAll('button, a[href], input, textarea, select, [role="button"]'),
      ).filter((el) => {
        const style = getComputedStyle(el)
        const rect = el.getBoundingClientRect()
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
      })
      const small = interactive
        .map((el) => {
          const rect = el.getBoundingClientRect()
          return {
            label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 48),
            w: Math.round(rect.width),
            h: Math.round(rect.height),
          }
        })
        .filter((t) => t.h < 44 || t.w < 44)

      // ---- text contrast against the real painted backdrop ----
      const blend = (fg, bg) => ({
        r: fg.r * fg.a + bg.r * (1 - fg.a),
        g: fg.g * fg.a + bg.g * (1 - fg.a),
        b: fg.b * fg.a + bg.b * (1 - fg.a),
        a: 1,
      })
      const backdropOf = (el) => {
        let node = el
        const stack = []
        while (node && node !== doc) {
          const style = getComputedStyle(node)
          const bg = parseColor(style.backgroundColor)
          // A gradient with no solid colour behind it (Tailwind's from-/via-/to-)
          // paints stops the colour walk cannot see. Average the stops so
          // white-on-dark-gradient is scored against dark, not against white.
          if (style.backgroundImage && style.backgroundImage.includes('gradient')) {
            const stops = style.backgroundImage.match(/rgba?\([^)]+\)/g) ?? []
            const parsed = stops.map(parseColor).filter((c) => c && c.a > 0)
            if (parsed.length && (!bg || bg.a === 0)) {
              const avg = parsed.reduce(
                (acc, c) => ({ r: acc.r + c.r / parsed.length, g: acc.g + c.g / parsed.length, b: acc.b + c.b / parsed.length, a: 1 }),
                { r: 0, g: 0, b: 0, a: 1 },
              )
              stack.push(avg)
              break
            }
          }
          if (bg && bg.a > 0) {
            stack.push(bg)
            if (bg.a === 1) break
          }
          node = node.parentElement
        }
        let base = { r: 255, g: 255, b: 255, a: 1 }
        for (let i = stack.length - 1; i >= 0; i -= 1) base = blend(stack[i], base)
        return base
      }
      const lum = ({ r, g, b }) => {
        const ch = (c) => {
          const s = c / 255
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
      }
      const ratio = (a, b) => {
        const [hi, lo] = lum(a) > lum(b) ? [lum(a), lum(b)] : [lum(b), lum(a)]
        return (hi + 0.05) / (lo + 0.05)
      }

      const textNodes = Array.from(document.querySelectorAll('p, h1, h2, h3, span, a, button, dt, dd, label'))
        .filter((el) => {
          const rect = el.getBoundingClientRect()
          if (rect.width < 4 || rect.height < 4) return false
          // Only leaf-ish nodes: no element children with their own text.
          const own = Array.from(el.childNodes)
            .filter((n) => n.nodeType === 3)
            .map((n) => n.textContent.trim())
            .join('')
          return own.length > 1
        })
        .map((el) => {
          const style = getComputedStyle(el)
          const fg = parseColor(style.color)
          if (!fg) return null
          const bg = backdropOf(el)
          const size = parseFloat(style.fontSize)
          const weight = Number(style.fontWeight) || 400
          const large = size >= 24 || (size >= 18.66 && weight >= 700)
          const cr = ratio(blend(fg, bg), bg)
          return {
            text: el.textContent.trim().slice(0, 40),
            cr: Math.round(cr * 100) / 100,
            need: large ? 3 : 4.5,
            size,
          }
        })
        .filter(Boolean)
        .filter((t) => t.cr < t.need)

      return {
        overflow,
        smallTargets: small,
        lowContrast: textNodes.slice(0, 12),
        title: document.title,
        headings: Array.from(document.querySelectorAll('h1')).map((h) => h.textContent.trim()),
      }
    },
    { parse: parseColor.toString(), VIEWPORT_WIDTH: VIEWPORT.width },
  )

  const shot = `/tmp/audit${route.replace(/\//g, '_') || '_root'}.png`
  await page.screenshot({ path: shot, fullPage: false })

  results.push({ route, variant: variant.name, errors, ...report, shot })
  await context.close()
}

const browser = await chromium.launch()
for (const variant of VARIANTS) {
  for (const route of ROUTES) {
    try {
      await auditRoute(browser, route, variant)
    } catch (error) {
      results.push({ route, variant: variant.name, fatal: String(error) })
    }
  }
}
await browser.close()

let failed = 0
for (const r of results) {
  const problems = []
  if (r.fatal) problems.push(`FATAL ${r.fatal}`)
  if (r.errors?.length) problems.push(`${r.errors.length} page error(s): ${r.errors[0]}`)
  if (r.overflow > 1) problems.push(`horizontal overflow ${r.overflow}px`)
  if (r.smallTargets?.length) problems.push(`${r.smallTargets.length} target(s) < 44px`)
  if (r.lowContrast?.length) problems.push(`${r.lowContrast.length} low-contrast text node(s)`)
  if (problems.length) failed += 1
  const status = problems.length ? 'FAIL' : 'PASS'
  console.log(`\n[${status}] ${r.variant}  ${r.route}`)
  for (const p of problems) console.log(`   - ${p}`)
  if (r.smallTargets?.length) {
    for (const t of r.smallTargets.slice(0, 6)) console.log(`     · ${t.w}x${t.h}  "${t.label}"`)
  }
  if (r.lowContrast?.length) {
    for (const t of r.lowContrast.slice(0, 6)) {
      console.log(`     · ${t.cr}:1 (needs ${t.need}) ${t.size}px  "${t.text}"`)
    }
  }
  if (r.headings?.length) console.log(`   h1: ${r.headings.join(' | ')}`)
}

console.log(`\n${results.length - failed}/${results.length} routes clean`)
process.exit(failed ? 1 : 0)
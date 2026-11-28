/**
 * Portfolio verification: runtime errors, console errors, the live-demo iframe,
 * and screenshots at three breakpoints. Run with the preview server on 4319:
 *   node scripts/portfolio-check.mjs
 */
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4319'
const OUT = '/tmp/pf-shots'
mkdirSync(OUT, { recursive: true })

const SIZES = [
  ['phone', 390, 844],
  ['tablet', 820, 1180],
  ['desktop', 1440, 900],
]

const browser = await chromium.launch()
let failures = 0

for (const [name, width, height] of SIZES) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
    locale: 'en-IN',
  })
  const page = await context.newPage()
  const errors = []
  const consoleErrors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text())
  })

  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)

  // Full-page screenshot
  await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true })

  // Section screenshots
  for (const id of ['demo', 'how', 'replay']) {
    const el = await page.$('#' + id)
    if (el) await el.screenshot({ path: `${OUT}/${name}-${id}.png` }).catch(() => {})
  }

  // Live demo: switch to "Try it yourself" and confirm the iframe loads the app
  let iframeOk = false
  try {
    await page.click('text=Try it yourself')
    await page.locator('iframe').scrollIntoViewIfNeeded()
    await page.waitForTimeout(3500)
    const inner = await page.evaluate(() => {
      const f = document.querySelector('iframe')
      try {
        return f?.contentDocument?.body?.innerText?.slice(0, 120) ?? ''
      } catch {
        return ''
      }
    })
    iframeOk = /Jansetu|Namaste|Speak/i.test(inner)
    await page.screenshot({ path: `${OUT}/${name}-try.png` })
  } catch (e) {
    errors.push('try-mode: ' + String(e))
  }

  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )

  console.log(`\n[${name} ${width}x${height}]`)
  console.log(`  horizontal overflow: ${overflow}px ${overflow > 1 ? '❌' : '✓'}`)
  console.log(`  iframe live app loaded: ${iframeOk ? '✓' : '❌'}`)
  console.log(`  page errors: ${errors.length}`)
  errors.slice(0, 5).forEach((e) => console.log('    ! ' + e))
  console.log(`  console errors: ${consoleErrors.length}`)
  consoleErrors.slice(0, 5).forEach((e) => console.log('    ~ ' + e))

  if (overflow > 1 || errors.length) failures++
  await context.close()
}

await browser.close()
console.log(`\n${failures === 0 ? '✅ portfolio OK' : '❌ ' + failures + ' breakpoint(s) with issues'}`)
process.exit(failures === 0 ? 0 : 1)
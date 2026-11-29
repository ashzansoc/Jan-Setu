/**
 * Captures the README screenshots by driving the real app at a phone viewport.
 * Run with the dev server up: node scripts/capture-readme.mjs
 */
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5174'
const OUT = 'docs/screenshots'
mkdirSync(OUT, { recursive: true })

const SETTINGS = {
  state: {
    uiLang: 'en', speechLang: 'hi-IN', languageChoice: 'hinglish', voiceSpeed: 1,
    textScale: 1, reduceMotion: true, name: 'Kamla', avatarId: 'kamla',
    avatarPhoto: null, onboarded: true,
  },
  version: 1,
}

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
  locale: 'en-IN',
  timezoneId: 'Asia/Kolkata',
})
await context.addInitScript((payload) => {
  window.localStorage.setItem('jansetu.settings.v1', JSON.stringify(payload))
}, SETTINGS)

const page = await context.newPage()

const shots = [
  ['home', '/'],
  ['complaints', '/complaints'],
  ['replay', '/replay'],
  ['actions', '/actions'],
  ['profile', '/profile'],
  ['places', '/places'],
  ['portal', '/portal-login'],
]

for (const [name, route] of shots) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(2200)
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('captured', name)
}

// The research + channel choice, driven through the real text fallback.
await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2000)
await page.getByText(/Type instead|Likhkar batayein/).first().click()
await page.waitForTimeout(500)
await page.locator('#type-input').fill('Mere ghar ke saamne teen hafte se kachra pada hai')
await page.getByRole('button', { name: /Aage badhein|Continue/ }).first().click()
await page.waitForTimeout(26000)
await page.screenshot({ path: `${OUT}/research.png` })
console.log('captured research')

await browser.close()
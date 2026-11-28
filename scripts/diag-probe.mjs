/**
 * Regression loop for the research-before-drafting flow.
 *
 * Drives the real UI (text fallback, no stubs), lets the app research the
 * authority, then asserts the two things that were broken:
 *   1. the portal offered to the citizen is an official page, never a PDF/blog;
 *   2. the mail/portal/both buttons render below the header, not above it.
 *
 * Exits non-zero on failure. Run: node scripts/diag-probe.mjs
 */
import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5174'
const TEXT = process.env.TEXT ?? 'Mere ghar ke saamne teen hafte se kachra pada hai'

const SETTINGS = {
  state: {
    uiLang: 'en', speechLang: 'hi-IN', languageChoice: 'hinglish', voiceSpeed: 1,
    textScale: 1, reduceMotion: true, name: 'Kamla', avatarId: 'kamla',
    avatarPhoto: null, onboarded: true,
  },
  version: 1,
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
await context.addInitScript((payload) => {
  window.localStorage.setItem('jansetu.settings.v1', JSON.stringify(payload))
}, SETTINGS)

const page = await context.newPage()
const logs = []
page.on('console', (msg) => logs.push(`${msg.type()}: ${msg.text()}`))
page.on('pageerror', (err) => logs.push(`pageerror: ${err.message}`))

await page.goto(BASE, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2500)

const typeBtn = page.getByText(/Type instead|Likhkar batayein/).first()
if (await typeBtn.count()) await typeBtn.click()
await page.waitForTimeout(600)
await page.locator('#type-input').fill(TEXT)
// Enter inserts a newline in the textarea; the sheet submits via its own button.
await page.getByRole('button', { name: /Aage badhein|Continue/ }).first().click()
await page.waitForTimeout(25000)

const researchLine = logs.find((l) => l.includes('RESEARCH:')) ?? ''
const portal = (researchLine.match(/portal=(\S+)/) ?? [])[1] ?? null
const reached = researchLine.length > 0
const portalOk =
  reached && !!portal && portal !== '-' && !/\.pdf($|\?)/i.test(portal) && /\.(nic\.in|gov\.in)(\/|$)/i.test(portal)

const body = await page.locator('body').innerText()
const headerAt = body.indexOf('जनSETU')
const questionAt = body.indexOf('Kya main unhe email bhejun')
const orderOk = headerAt >= 0 && questionAt >= 0 && headerAt < questionAt

console.log('=== LOOP VERDICT ===')
console.log(`portal=${portal}`)
console.log(reached ? (portalOk ? 'GREEN: portal is official' : 'RED: portal is not official') : 'RED: never reached research')
console.log(`order=${orderOk ? 'GREEN' : 'RED'} (header@${headerAt} question@${questionAt})`)

const failed = !portalOk || !orderOk
console.log(failed ? 'RESULT: FAIL' : 'RESULT: PASS')
await browser.close()
process.exit(failed ? 1 : 0)
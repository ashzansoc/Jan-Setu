/**
 * Stream the device's web console to a file while the app is used.
 *
 * Usage: node scripts/device-log.mjs [seconds] > /tmp/device.log
 * Requires `iproxy 9222:9222 -u <udid>` to be running.
 */
import { appendFileSync, writeFileSync } from 'node:fs'

const seconds = Number(process.argv[2] ?? 120)
const out = process.argv[3] ?? '/tmp/jansetu-device.log'
writeFileSync(out, '')

const list = await (await fetch('http://127.0.0.1:9222/json')).json()
const page = list.find((p) => p.type === 'page')
if (!page) throw new Error('no WebView page — is the app running and unlocked?')

const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
ws.onmessage = (event) => {
  const m = JSON.parse(event.data)
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m)
    pending.delete(m.id)
    return
  }
  if (m.method === 'Runtime.consoleAPICalled') {
    const text = m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')
    if (/jansetu/i.test(text)) appendFileSync(out, `${new Date().toISOString()} ${text}\n`)
  }
  if (m.method === 'Log.entryAdded') {
    const text = m.params.entry.text
    if (/jansetu|speech|audio/i.test(text)) appendFileSync(out, `${new Date().toISOString()} ${text}\n`)
  }
}
await new Promise((r) => (ws.onopen = r))
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
await send('Runtime.enable')
await send('Log.enable')
console.log(`capturing for ${seconds}s → ${out}`)
setTimeout(() => process.exit(0), seconds * 1000)
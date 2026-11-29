/**
 * A small persistent trace of what the citizen said and how the app routed it.
 *
 * The device console is not reachable from here (idevicesyslog carries no app
 * lines), so entries go to localStorage — which survives relaunches — and the
 * most recent ones are rendered on screen for reading over a screenshot.
 */

const KEY = 'jansetu:log'
const MAX = 120

export interface LogEntry {
  at: string
  text: string
}

function read(): LogEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as LogEntry[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function write(entries: LogEntry[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(-MAX)))
  } catch {
    /* storage full or blocked — logging must never break the app */
  }
}

export function logLine(text: string): void {
  const at = new Date().toISOString().slice(11, 19)
  const entry: LogEntry = { at, text }
  write([...read(), entry])
  console.info(`[jansetu log] ${at} ${text}`)
}

export function logTail(count = 3): LogEntry[] {
  return read().slice(-count)
}

export function clearLog(): void {
  write([])
}
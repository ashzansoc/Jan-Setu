import { useEffect, useState } from 'react'
import { logTail } from '@/lib/log'
import { DEBUG_LOG_ENABLED } from '@/lib/debug-log'

/**
 * On-screen trace for testers. The WebView console needs the inspector; this
 * shows the same SAID / ROUTE / REPLY / ERR lines on the device so a failed
 * turn can be read or screenshotted without a Mac.
 */
export function DebugLogPanel() {
  const [lines, setLines] = useState<{ at: string; text: string }[]>([])

  useEffect(() => {
    if (!DEBUG_LOG_ENABLED) return
    const tick = () => setLines(logTail(14))
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [])

  if (!DEBUG_LOG_ENABLED || !lines.length) return null

  return (
    <div className="fixed inset-x-2 bottom-2 z-[60] rounded-lg bg-black/85 p-2 font-mono text-[10px] leading-tight text-white/90">
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(lines.map((l) => `${l.at} ${l.text}`).join('\n'))
        }}
        className="mb-1 rounded bg-white/15 px-2 py-1 text-[10px] font-bold text-white"
      >
        Copy log
      </button>
      {lines.map((line, index) => (
        <div key={`${line.at}-${index}`} className="truncate">
          <span className="text-white/50">{line.at}</span> {line.text}
        </div>
      ))}
    </div>
  )
}
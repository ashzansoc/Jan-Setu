/**
 * In-app debug log.
 *
 * The WebView console is only readable with the inspector attached, which is
 * not always available. These lines are kept in memory and rendered on screen
 * when the build sets VITE_DEBUG_LOG=1, so a tester can read or screenshot the
 * trace without a Mac.
 */
import { create } from 'zustand'

const MAX_LINES = 40

interface DebugLogState {
  lines: string[]
  push: (line: string) => void
  clear: () => void
}

export const useDebugLog = create<DebugLogState>((set) => ({
  lines: [],
  push: (line) =>
    set((state) => {
      const stamp = new Date().toLocaleTimeString()
      return { lines: [...state.lines, `${stamp} ${line}`].slice(-MAX_LINES) }
    }),
  clear: () => set({ lines: [] }),
}))

export function logLine(line: string): void {
  useDebugLog.getState().push(line)
  console.info(`[jansetu] ${line}`)
}

export const DEBUG_LOG_ENABLED = import.meta.env.VITE_DEBUG_LOG === '1'
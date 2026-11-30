import { logLine } from '@/lib/log'

export interface LlmTrace {
  provider: string
  model: string
  ms: number
  status: string
  inTokens?: number
  outTokens?: number
  promptHash?: string
  fallback?: string
}

/** One line per model call, so Mistral usage is provable from the trace. */
export function traceLlm(t: LlmTrace): void {
  const hash = t.promptHash ?? String(Math.abs(hashString(t.model + t.status)) % 100000)
  logLine(
    `LLM ${t.provider}/${t.model} ${t.status} ${Math.round(t.ms)}ms prompt=${hash} in=${t.inTokens ?? '-'} out=${t.outTokens ?? '-'}${t.fallback ? ` fallback=${t.fallback}` : ''}`,
  )
}

function hashString(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0
  return hash
}
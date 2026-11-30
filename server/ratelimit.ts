/**
 * Per-client token bucket for the STT endpoints.
 *
 * Speech is expensive and the API key is ours, so both the REST route and the
 * WebSocket upgrade are rate limited per client IP. Buckets are in-memory: this
 * process is single-instance by design (SQLite + browser sessions).
 */

interface Bucket {
  tokens: number
  updatedAt: number
}

const buckets = new Map<string, Bucket>()

export function allowRequest(clientId: string, ratePerMinute = 30, burst = 10): boolean {
  const now = Date.now()
  const bucket = buckets.get(clientId) ?? { tokens: burst, updatedAt: now }

  // Refill continuously.
  const elapsedMinutes = (now - bucket.updatedAt) / 60000
  bucket.tokens = Math.min(burst, bucket.tokens + elapsedMinutes * ratePerMinute)
  bucket.updatedAt = now

  if (bucket.tokens < 1) {
    buckets.set(clientId, bucket)
    return false
  }
  bucket.tokens -= 1
  buckets.set(clientId, bucket)
  return true
}

/** Drop idle buckets so a long-running process does not grow forever. */
export function pruneBuckets(maxIdleMs = 10 * 60 * 1000): void {
  const now = Date.now()
  for (const [key, bucket] of buckets) {
    if (now - bucket.updatedAt > maxIdleMs) buckets.delete(key)
  }
}

export function clientIdFrom(value: string | undefined): string {
  return (value ?? 'local').split(',')[0].trim() || 'local'
}
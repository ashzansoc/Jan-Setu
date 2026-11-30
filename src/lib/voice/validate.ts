/**
 * Context-aware transcript validation.
 *
 * A dictionary of mishearings alone is too blunt: "nali" can be a legitimate
 * transliteration of "naali", and "billi" is a real word. A result is only
 * suspicious when a known confusable appears *and* the surrounding context
 * points at the intended term, or when the live partial and the final disagree
 * on that word.
 *
 * The caller re-transcribes once and keeps both versions; nothing is ever
 * substituted automatically.
 */

interface Confusable {
  /** What the recogniser produced. */
  wrong: string
  /** What the speaker most likely said. */
  right: string
  /** Words that, nearby, make the wrong reading implausible. */
  context: RegExp
}

const CONFUSABLES: Confusable[] = [
  { wrong: 'ud', right: 'sun', context: /sun|rahe|rahi|paa|kar/i },
  { wrong: 'billi', right: 'bijli', context: /bijli|light|meter|current|band|chali/i },
  { wrong: 'nali', right: 'naali', context: /naali|paani|water|overflow|block|gandagi/i },
  { wrong: 'sikayat', right: 'shikayat', context: /shikayat|complaint|darj|register/i },
  { wrong: 'samundar', right: 'samajh', context: /samajh|nahi|aaya|samjh/i },
]

const hasWord = (text: string, word: string) =>
  new RegExp(`\\b${word}\\b`, 'i').test(text)

/** True when a confusable is present and the context contradicts it. */
export function isSuspicious(text: string): boolean {
  return CONFUSABLES.some(
    (entry) => hasWord(text, entry.wrong) && entry.context.test(text) && !hasWord(text, entry.right),
  )
}

/** The streaming partial and the final disagreeing on a content word. */
export function partialDisagrees(partial: string, final: string): boolean {
  if (!partial || !final) return false
  const a = partial.toLowerCase().split(/\s+/).filter(Boolean)
  const b = new Set(final.toLowerCase().split(/\s+/).filter(Boolean))
  const shared = a.filter((word) => b.has(word))
  // A final that dropped most of the partial's words is a re-segmentation, not
  // a correction; only flag when the overlap is high but a word changed.
  if (!a.length || shared.length / a.length < 0.6) return false
  return a.some((word) => !b.has(word) && word.length > 2)
}

export interface ValidationResult {
  text: string
  rechecked: boolean
  original: string
}

/**
 * Validate a transcript, re-transcribing once when suspicious. The retry is
 * used only if it clears the suspicion; both versions are returned so the
 * caller can log the comparison.
 */
export async function validateTranscript(
  primary: string,
  retry: (() => Promise<string | null>) | null,
  partial = '',
): Promise<ValidationResult> {
  const suspicious = isSuspicious(primary) || partialDisagrees(partial, primary)
  if (!suspicious || !retry) return { text: primary, rechecked: false, original: primary }

  const second = await retry()
  if (!second) return { text: primary, rechecked: false, original: primary }
  if (!isSuspicious(second) && !partialDisagrees(partial, second)) {
    return { text: second, rechecked: true, original: primary }
  }
  return { text: primary, rechecked: true, original: primary }
}
/**
 * Structured complaint fields.
 *
 * The conversation is the source of truth; this is the usable projection of it.
 * Every turn re-extracts and merges, so corrections overwrite and earlier
 * answers are never lost.
 */

export interface ComplaintFields {
  provider: string | null
  consumerNumber: string | null
  location: string | null
  previousBill: number | null
  currentBill: number | null
  issue: string | null
  cycle: string | null
  mobile: string | null
  documents: string[]
}

export const EMPTY_FIELDS: ComplaintFields = {
  provider: null,
  consumerNumber: null,
  location: null,
  previousBill: null,
  currentBill: null,
  issue: null,
  cycle: null,
  mobile: null,
  documents: [],
}

const PROVIDERS = /bsses?|bses|rajdhani|yamla|power|dakh[^ ]*|electricity board/i

/** Pull new values out of a citizen's message, preserving what is known. */
export function extractFields(text: string, current: ComplaintFields = EMPTY_FIELDS): ComplaintFields {
  const next: ComplaintFields = { ...current, documents: [...current.documents] }
  const value = text.trim()

  const provider = value.match(PROVIDERS)
  if (provider && !next.provider) next.provider = provider[0]

  const consumer = value.match(/\b\d{8,12}\b/)
  if (consumer && !next.consumerNumber) next.consumerNumber = consumer[0]

  const mobile = value.match(/\b(?:\+91)?[6-9]\d{9}\b/)
  if (mobile && !next.mobile) next.mobile = mobile[0]

  // "previous was 1800, current is 7400"
  const previous = value.match(/previous(?:ly)?[^0-9]{0,12}(\d{2,6})/i)
  const currentMatch = value.match(/current(?:ly)?[^0-9]{0,12}(\d{2,6})/i)
  if (previous) next.previousBill = Number(previous[1])
  if (currentMatch) next.currentBill = Number(currentMatch[1])

  const cycle = value.match(/(?:billing|current|this|last)\s+cycle[^.]{0,30}/i)
  if (cycle && !next.cycle) next.cycle = cycle[0].slice(0, 60)
  if (!next.issue && value.length > 12 && !/previous|current|bill|number/i.test(value)) {
    next.issue = value.slice(0, 120)
  }

  return next
}

/** Human summary used in the email body and the portal description. */
export function describeFields(fields: ComplaintFields): string {
  const parts: string[] = []
  if (fields.provider) parts.push(`Provider: ${fields.provider}`)
  if (fields.consumerNumber) parts.push(`Consumer: ${fields.consumerNumber}`)
  if (fields.location) parts.push(`Area: ${fields.location}`)
  if (fields.previousBill) parts.push(`Previous bill: Rs ${fields.previousBill}`)
  if (fields.currentBill) parts.push(`Current bill: Rs ${fields.currentBill}`)
  if (fields.cycle) parts.push(`Cycle: ${fields.cycle}`)
  return parts.join(' | ')
}
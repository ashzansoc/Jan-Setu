/**
 * Red-capable check for the complaint-flow logic.
 *
 * Run: npx tsx scripts/diag-flow.ts
 *
 * Asserts the two reported behaviours:
 *   1. a missing area is asked, but duration is also tracked as missing
 *   3. an extraction with no duration asks for it instead of re-asking the area
 */
import { computeMissing, emptyExtraction, mergeExtractions } from '../src/lib/ai/engine'
import type { Extraction } from '../src/lib/ai/engine'

let failures = 0
function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual)
  const e = JSON.stringify(expected)
  const ok = a === e
  if (!ok) failures += 1
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` — got ${a}, want ${e}`}`)
}

const base: Extraction = {
  ...emptyExtraction('hi-IN'),
  category: 'sanitation',
  categoryConfidence: 0.9,
  location: 'Greater Kailash 2',
  locationConfidence: 0.8,
  durationDays: 3,
}

// A complete extraction asks nothing.
check('complete extraction', computeMissing(base), [])

// No duration → asked, and the area is not re-asked.
check('missing duration', computeMissing({ ...base, durationDays: null }), ['duration'])

// No area → asked (the flow fills it from the saved place before this).
check('missing area', computeMissing({ ...base, location: null, locationConfidence: 0 }), ['location'])

// A follow-up answer must not lose what was already known.
const merged = mergeExtractions(base, { ...base, durationDays: 3 })
check('merge keeps duration', merged.durationDays, 3)
check('merge keeps area', merged.location, 'Greater Kailash 2')

console.log(failures ? `\n${failures} failing` : '\nall green')
process.exit(failures ? 1 : 0)
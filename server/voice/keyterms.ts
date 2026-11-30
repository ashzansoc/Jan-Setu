/**
 * Categorised keyterms for Sarvam Saaras v4.
 *
 * Keyterms bias recognition; they do not guarantee it. The list is capped at
 * Sarvam's 50-term limit, so the most confusable words come first.
 */

const CONVERSATIONAL = [
  'mereko', 'tereko', 'aap', 'mujhe', 'suniye', 'sun paa rahe', 'sun paa rahi',
  'samajh nahi aaya', 'kya kar rahe ho', 'theek hai', 'chalo',
]

const DELHI = ['mcd', 'nagar nigam', 'mohalla', 'gali', 'saamne', 'bahar', 'andar', 'paas']

const MUNICIPAL = ['kachra', 'kooda', 'gandagi', 'naali', 'nala', 'shikayat', 'ward', 'zone']

const ELECTRICITY = ['bijli', 'billi', 'meter', 'cut', 'voltage', 'pole', 'tar']

const WATER = ['paani', 'water', 'leak', 'supply', 'tank', 'pipe']

const DEPARTMENTS = ['adhikari', 'aafsar', 'portal', 'complaint', 'samasya', 'helpline']

/** 50 terms max, first-listed wins when the cap is hit. */
export const KEYTERMS = [
  ...new Set([...CONVERSATIONAL, ...MUNICIPAL, ...ELECTRICITY, ...WATER, ...DELHI, ...DEPARTMENTS]),
].slice(0, 50)
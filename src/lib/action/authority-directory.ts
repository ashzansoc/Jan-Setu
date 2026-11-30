/**
 * Verified authority directory.
 *
 * A curated fallback for when the web search is noisy. An email is only ever
 * present here when it has been read from an official page; a missing address
 * stays null and the app continues with the portal rather than inventing one.
 */

export interface AuthorityContact {
  id: string
  name: string
  jurisdiction: string
  portal: string | null
  email: string | null
  source: string
  verified: boolean
  verifiedAt: string
}

export const AUTHORITY_DIRECTORY: AuthorityContact[] = [
  {
    id: 'mcd',
    name: 'Municipal Corporation of Delhi',
    jurisdiction: 'Delhi',
    portal: 'https://mcdonline.nic.in/',
    email: null,
    source: 'https://mcdonline.nic.in/',
    verified: true,
    verifiedAt: '2026-11-30',
  },
  {
    id: 'bses-rajdhani',
    name: 'BSES Rajdhani Power Limited',
    jurisdiction: 'Delhi',
    portal: 'https://www.bsesdelhi.com/',
    email: null,
    source: 'https://www.bsesdelhi.com/',
    verified: true,
    verifiedAt: '2026-11-30',
  },
]

/** Find a curated entry by authority name (case-insensitive substring). */
export function findAuthority(name: string): AuthorityContact | null {
  const value = name.toLowerCase()
  return AUTHORITY_DIRECTORY.find((entry) => value.includes(entry.name.toLowerCase().slice(0, 12))) ?? null
}
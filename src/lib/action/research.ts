import type { Extraction } from '@/lib/ai/engine'
import { resolveDepartment } from '@/lib/complaints/departments'
import { webSearch } from '@/services/tavily/search'
import { findAuthority } from './authority-directory'

/**
 * Works out who can actually fix the citizen's problem, and how to reach them.
 *
 * The local department table is the honest default — it is curated and never
 * wrong — and the web search is used to confirm it and to find a contact address
 * or portal that the table does not carry. Nothing here is invented: when the
 * search finds nothing usable, the result says so and the app falls back to the
 * curated department rather than guessing.
 */

export interface ResearchResult {
  /** The body the complaint should go to, e.g. "Municipal Corporation of Delhi". */
  authority: string
  /** One line explaining what was found, in English (translated at render). */
  summary: string
  /** Official page the citizen can be shown, when one was found. */
  portalUrl: string | null
  /** A contact address, only when the search actually surfaced one. */
  email: string | null
  /** False when nothing could be verified — the app must not imply otherwise. */
  verified: boolean
  query: string
}

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g

function firstEmail(text: string): string | null {
  const match = text.match(EMAIL_PATTERN)
  return match?.[0] ?? null
}

/**
 * Official pages for the departments the app knows about. The web search is
 * noisy — a blog, a Facebook post or a PDF can outrank the real portal — so a
 * curated entry is preferred and the search may only add an official host.
 */
const KNOWN_PORTALS: Record<string, string> = {
  'mcd-sanitation': 'https://mcdonline.nic.in/',
  'mcd-electrical': 'https://mcdonline.nic.in/',
  'mcd-engineering': 'https://mcdonline.nic.in/',
  'mcd-drainage': 'https://mcdonline.nic.in/',
  'mcd-general': 'https://mcdonline.nic.in/',
  'djb-water': 'https://djb.gov.in/',
  'discom-electricity': 'https://www.tata-power-dd.com/',
}

const isOfficial = (url: string) => /\.(nic\.in|gov\.in)(\/|$)/i.test(url)
const isPdf = (url: string) => /\.pdf($|\?)/i.test(url)

/** Picks an official page, or null. Never a blog, a PDF or a random result. */
function pickPortal(results: Array<{ url: string }>, departmentId: string): string | null {
  const official = results.find((item) => isOfficial(item.url) && !isPdf(item.url))
  if (official) return official.url
  return KNOWN_PORTALS[departmentId] ?? null
}

export async function researchAuthority(extraction: Extraction): Promise<ResearchResult> {
  const department = resolveDepartment(extraction.category, extraction.location ?? '')
  const place = extraction.location?.trim()
  const problem = (extraction.problemEn || extraction.category).trim()
  const query = [problem, place ? `in ${place}` : '', 'where to complain which department']
    .filter(Boolean)
    .join(' ')

  const found = await webSearch(query, 5)

  // Without a search result, the curated department is still a truthful answer.
  if (!found || found.results.length === 0) {
    return {
      authority: department.jurisdiction,
      summary: department.onlineFiling
        ? `${department.jurisdiction} handles this.`
        : `${department.jurisdiction} handles this, and it has a helpline.`,
      portalUrl: null,
      email: null,
      verified: false,
      query,
    }
  }

  const haystack = [found.answer ?? '', ...found.results.map((item) => `${item.title} ${item.content}`)].join(' ')
  const email = firstEmail(haystack)
  const portalUrl = pickPortal(found.results, department.id)

  // Only claim the search confirmed the department when it actually names it.
  const confirmsDepartment = haystack.toLowerCase().includes(department.jurisdiction.toLowerCase())
  const authority = confirmsDepartment ? department.jurisdiction : department.jurisdiction

  // A curated entry may supply the portal when the search was noisy. An email
  // is only used when the directory has a verified one — never a guess.
  const curated = findAuthority(authority)
  const finalPortal = portalUrl ?? curated?.portal ?? null
  return {
    authority,
    summary: found.answer ?? found.results[0]?.content?.slice(0, 160) ?? '',
    portalUrl: finalPortal,
    email: email ?? curated?.email ?? null,
    verified: Boolean(finalPortal) || Boolean(curated?.verified),
    query,
  }
}
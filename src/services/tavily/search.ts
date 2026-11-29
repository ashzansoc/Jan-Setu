/**
 * Web search through Tavily.
 *
 * The app has no backend in the mobile build, so the citizen's device calls
 * Tavily directly with an embedded key. Used to find out which authority
 * actually handles a problem, and how to reach it, before anything is drafted.
 *
 * Any failure resolves null: a search outage must degrade the conversation, not
 * break it.
 */

const ENDPOINT = 'https://api.tavily.com/search'
const KEY = import.meta.env.VITE_TAVILY_API_KEY?.trim() ?? ''

export interface SearchResult {
  title: string
  url: string
  content: string
  score: number
}

export interface SearchResponse {
  answer: string | null
  results: SearchResult[]
}

export function isSearchActive(): boolean {
  return KEY.length > 0
}

export async function webSearch(query: string, maxResults = 5): Promise<SearchResponse | null> {
  if (!KEY || !query.trim()) return null

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
      signal: controller.signal,
      body: JSON.stringify({
        query: query.trim(),
        max_results: maxResults,
        search_depth: 'advanced',
        include_answer: true,
      }),
    })
    if (!response.ok) {
      console.warn('[jansetu research] Tavily search failed', response.status)
      return null
    }
    const payload = (await response.json()) as {
      answer?: unknown
      results?: Array<{ title?: unknown; url?: unknown; content?: unknown; score?: unknown }>
    }
    const results: SearchResult[] = Array.isArray(payload.results)
      ? payload.results
          .filter((item) => typeof item.url === 'string')
          .map((item) => ({
            title: typeof item.title === 'string' ? item.title : '',
            url: typeof item.url === 'string' ? item.url : '',
            content: typeof item.content === 'string' ? item.content : '',
            score: typeof item.score === 'number' ? item.score : 0,
          }))
      : []
    return {
      answer: typeof payload.answer === 'string' && payload.answer.trim() ? payload.answer.trim() : null,
      results,
    }
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}
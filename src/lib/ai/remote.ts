import type { SpeechLang } from '@/lib/complaints/types'
import { API_BASE } from '@/lib/api'
import { PROBLEM_PHRASE } from './lexicon'
import { analyze, computeMissing, type EngineResult, type Extraction } from './engine'

/**
 * Client-side bridge to the optional model step.
 *
 * Contract: always returns a usable EngineResult. If the API is absent,
 * unconfigured, slow, or returns something that doesn't validate, we fall back
 * to the local engine. The user never sees a dead end because of infrastructure.
 */

const REMOTE_ENABLED = import.meta.env.VITE_AI_MODE === 'remote'

/**
 * Direct mode: the packaged app carries its own key and talks to OpenRouter
 * itself, because there is no server to proxy through. The key is visible to
 * anyone holding the bundle — acceptable for a personal sideloaded build, not
 * for distribution.
 */
const DIRECT_KEY = import.meta.env.VITE_OPENROUTER_API_KEY?.trim() ?? ''
const DIRECT_MODEL = import.meta.env.VITE_OPENROUTER_MODEL?.trim() || 'mistralai/mistral-nemo'
const DIRECT_LLM = !API_BASE && DIRECT_KEY.length > 0

const SYSTEM_PROMPT = `You convert a citizen's spoken complaint about a municipal problem in India into structured JSON.

Rules:
- Understand Hindi (Devanagari), romanised Hindi, Hinglish and English.
- category must be one of: sanitation, streetlight, water, road, drainage, other.
- location: only a place the citizen actually named (locality, sector, street, pincode). Never invent one. Use null if absent.
- durationDays: convert "teen hafte" to 21. Use null if absent.
- urgency: "high" only for stated danger or emergency.
- problemEn / problemHi: one short factual phrase each.
- categoryConfidence and locationConfidence are your honest 0..1 estimates.
Return JSON only.`

function stripFences(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced) return fenced[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  return start >= 0 && end > start ? text.slice(start, end + 1) : text
}

async function directExtract(text: string, context?: string): Promise<RemoteExtraction | null> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${DIRECT_KEY}`,
    },
    body: JSON.stringify({
      model: DIRECT_MODEL,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: context
            ? `Conversation so far:\n${context}\n\nCurrent message: ${text}`
            : text,
        },
      ],
    }),
  })
  if (!response.ok) return null
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: unknown } }>
  }
  const content = payload.choices?.[0]?.message?.content
  if (typeof content !== 'string') return null
  return JSON.parse(stripFences(content)) as RemoteExtraction
}

interface RemoteExtraction {
  category: Extraction['category']
  categoryConfidence: number
  problemEn: string
  problemHi: string
  location: string | null
  locationConfidence: number
  durationDays: number | null
  urgency: 'normal' | 'high'
  language: Extraction['language']
}

function toExtraction(model: RemoteExtraction): Extraction {
  return {
    category: model.category,
    categoryConfidence: model.categoryConfidence,
    categoryScores: {
      sanitation: 0,
      streetlight: 0,
      water: 0,
      road: 0,
      drainage: 0,
      electricity: 0,
      other: 0,
    },
    problemEn: model.problemEn || PROBLEM_PHRASE[model.category].en,
    problemHi: model.problemHi || PROBLEM_PHRASE[model.category].hi,
    location: model.location,
    locationConfidence: model.locationConfidence,
    durationDays: model.durationDays,
    urgency: model.urgency,
    language: model.language,
    speechLang:
      model.language === 'bn'
        ? 'bn-IN'
        : model.language === 'ta'
          ? 'ta-IN'
          : model.language === 'en'
            ? 'en-IN'
            : 'hi-IN',
  }
}

export async function analyzeInput(
  text: string,
  options: { speechLang?: SpeechLang; context?: string } = {},
): Promise<EngineResult> {
  const local = () => analyze(text, options)
  if (!REMOTE_ENABLED) return local()

  try {
    let model: RemoteExtraction | null = null
    if (DIRECT_LLM) {
      model = await directExtract(text, options.context)
    } else {
      const response = await fetch(`${API_BASE}/api/understand`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    })
      if (!response.ok) return local()

      const payload = (await response.json()) as { ok?: boolean; extraction?: RemoteExtraction }
      if (!payload.ok || !payload.extraction) return local()
      model = payload.extraction
    }
    if (!model) return local()

    const extraction = toExtraction(model)

    // The model can misread a clear keyword ("kachra" → streetlight). When the
    // local engine is confident and disagrees, the deterministic reading wins —
    // a wrong department is worse than a missed nuance.
    const localResult = local()
    if (
      localResult.extraction.categoryConfidence >= 0.6 &&
      localResult.extraction.category !== extraction.category
    ) {
      console.info(
        `[jansetu ai] category corrected by lexicon: ${extraction.category} → ${localResult.extraction.category}`,
      )
      return localResult
    }

    return { extraction, missing: computeMissing(extraction) }
  } catch {
    return local()
  }
}

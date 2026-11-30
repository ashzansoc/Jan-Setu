import { create } from 'zustand'
import type { ComplaintDraft } from '@/lib/complaints/types'
import { resolveDepartment } from '@/lib/complaints/departments'
import type { Extraction, MissingField } from '@/lib/ai/engine'
import type { AsrErrorCode } from '@/lib/voice/asr'
import type { Dictionary } from '@/lib/i18n/en'

export type Phase =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'clarifying'
  | 'ready'
  | 'submitting'
  | 'done'
  | 'error'

export type ErrorKey = keyof Dictionary['errors']

export interface Turn {
  id: string
  role: 'user' | 'assistant'
  text: string
}

interface ConversationState {
  phase: Phase
  turns: Turn[]
  transcript: string
  interim: string
  extraction: Extraction | null
  /** Structured complaint data extracted from the conversation. */
  fields: import('@/lib/complaint/fields').ComplaintFields
  missing: MissingField[]
  question: MissingField | null
  asked: MissingField[]
  /** True once the app has summarised and is waiting for a yes. */
  pendingConfirm: boolean
  /** What the research step found about who handles this. */
  research: import('@/lib/action/research').ResearchResult | null
  /** True while the app waits for mail / portal / both. */
  pendingChoice: boolean
  draft: ComplaintDraft | null
  complaintId: string | null
  errorKey: ErrorKey | null
  asrError: AsrErrorCode | null
  /** Raw reason from the platform, shown under the localised message. */
  errorDetail: string | null
  /** Latest routing verdict (conversation vs action, and which channel). */
  route: import('@/lib/ai/decide').RouteDecision | null

  reset: () => void
  setPhase: (phase: Phase) => void
  setInterim: (text: string) => void
  addTurn: (role: Turn['role'], text: string) => void
  clearTurns: () => void
  setExtraction: (extraction: Extraction, missing: MissingField[]) => void
  setFields: (fields: import('@/lib/complaint/fields').ComplaintFields) => void
  setTranscript: (transcript: string) => void
  setQuestion: (question: MissingField | null, asked: MissingField[]) => void
  setPendingConfirm: (pending: boolean) => void
  setResearch: (research: import('@/lib/action/research').ResearchResult | null) => void
  setPendingChoice: (pending: boolean) => void
  setDraft: (draft: ComplaintDraft | null, complaintId: string | null) => void
  updateDraft: (patch: Partial<ComplaintDraft>) => void
  setError: (key: ErrorKey | null, asrError?: AsrErrorCode | null, detail?: string | null) => void
  setRoute: (route: import('@/lib/ai/decide').RouteDecision | null) => void
}

let turnCounter = 0

export const useConversation = create<ConversationState>((set) => ({
  phase: 'idle',
  turns: [],
  transcript: '',
  interim: '',
  extraction: null,
  fields: { provider:null, consumerNumber:null, location:null, previousBill:null, currentBill:null, issue:null, cycle:null, mobile:null, documents:[] },
  setFields: (fields) => set({ fields }),
  missing: [],
  question: null,
  asked: [],
  pendingConfirm: false,
  research: null,
  pendingChoice: false,
  draft: null,
  complaintId: null,
  errorKey: null,
  asrError: null,
  errorDetail: null,
  route: null,

  reset: () =>
    set({
      phase: 'idle',
      turns: [],
      transcript: '',
      interim: '',
      extraction: null,
    fields: { provider:null, consumerNumber:null, location:null, previousBill:null, currentBill:null, issue:null, cycle:null, mobile:null, documents:[] },
      missing: [],
      question: null,
      asked: [],
      pendingConfirm: false,
      research: null,
      pendingChoice: false,
      draft: null,
      complaintId: null,
      errorKey: null,
      asrError: null,
      errorDetail: null,
      route: null,
    }),

  setPhase: (phase) => set({ phase }),
  setInterim: (interim) => set({ interim }),

  addTurn: (role, text) => {
    const cleaned = text.trim()
    if (!cleaned) return
    turnCounter += 1
    set((state) => ({
      turns: [...state.turns, { id: `t${turnCounter}`, role, text: cleaned }],
    }))
  },

  clearTurns: () => set({ turns: [] }),

  setExtraction: (extraction, missing) => set({ extraction, missing }),
  setTranscript: (transcript) => set({ transcript }),

  setQuestion: (question, asked) => set({ question, asked }),

  setPendingConfirm: (pendingConfirm) => set({ pendingConfirm }),

  setResearch: (research) => set({ research }),

  setPendingChoice: (pendingChoice) => set({ pendingChoice }),

  setDraft: (draft, complaintId) => set({ draft, complaintId }),

  updateDraft: (patch) =>
    set((state) => {
      if (!state.draft) return state
      const next: ComplaintDraft = { ...state.draft, ...patch }
      // Category or location changes can move ownership to a different body.
      const department =
        patch.category !== undefined || patch.location !== undefined
          ? resolveDepartment(next.category, next.location.label)
          : next.department
      return { draft: { ...next, department } }
    }),

  setRoute: (route) => set({ route }),

  setError: (errorKey, asrError = null, errorDetail = null) =>
    set({ errorKey, asrError, errorDetail, phase: errorKey ? 'error' : 'idle' }),
}))

/** Small transient store for microphone amplitude — read imperatively, never rendered. */
interface LevelState {
  level: number
  setLevel: (value: number) => void
}

export const useAudioLevel = create<LevelState>((set) => ({
  level: 0,
  setLevel: (level) => set({ level }),
}))

/**
 * Output amplitude of the active ElevenLabs playback, so the orb's speaking
 * animation follows real audio instead of a timer.
 */
export const useSpeakingLevel = create<LevelState>((set) => ({
  level: 0,
  setLevel: (level) => set({ level }),
}))

import {
  computeMissing,
  emptyExtraction,
  mergeExtractions,
  type Extraction,
  type MissingField,
} from '@/lib/ai/engine'
import { analyzeInput } from '@/lib/ai/remote'
import { useConversation, useAudioLevel } from '@/state/conversation'
import { useComplaints, draftFromExtraction } from '@/state/complaints'
import { usePlaces } from '@/state/places'
import { describeFields, extractFields } from '@/lib/complaint/fields'
import { useSettings } from '@/state/settings'
import { Capacitor } from '@capacitor/core'
import { isAsrSupported, isSecureContextOk, startAsr, type AsrHandlers, type AsrSession } from '@/lib/voice/asr'
import { isNativeAsrSupported, startNativeAsr } from '@/lib/voice/native-asr'
import { isStreamingSupported, startStreamingAsr } from '@/lib/voice/stream-asr'
import {
  startRecorderAsr,
  isRecorderSupported,
  isSttConfigured,
  isNonSpeechTranscript,
  type RecorderSession,
} from '@/lib/voice/recorder-asr'
import { isElevenLabsActive, loadVoiceConfig } from '@/services/elevenlabs'
import { type LevelSession } from '@/lib/voice/levels'
import { cancelSpeech, speak } from '@/lib/voice/tts'
import { isElevenLabsSpeaking } from '@/services/elevenlabs/tts'
import { isSarvamSpeaking } from '@/services/sarvam/tts'
import { CATEGORY_LABEL, type UiLang } from '@/lib/complaints/types'
import { CATEGORY_LEXICON } from '@/lib/ai/lexicon'
import { forPastDuration } from '@/lib/format'
import { dictFor } from '@/lib/i18n'
import { API_BASE } from '@/lib/api-base'
import { decideRoute } from '@/lib/ai/decide'
import { conversationalReply } from '@/lib/ai/chat'
import { logLine } from '@/lib/log'
import { researchAuthority } from '@/lib/action/research'
import { Browser } from '@capacitor/browser'

/**
 * The conversation controller.
 *
 * Kept outside React so a listening turn survives re-renders and route changes.
 * Every UI surface calls these four functions and reads state from the store.
 */

let asrSession: AsrSession | null = null
/** Used where the Web Speech API does not exist (the packaged iOS app). */
let recorderSession: RecorderSession | null = null
/** Realtime streaming session (Sarvam over the backend socket). */
let streamSession: AsrSession | null = null
let levelSession: LevelSession | null = null
let navigate: ((to: string) => void) | null = null
let pendingFinal = ''
/** Last utterance we actually processed, with its time — used to drop repeats. */
let lastIngest = { text: '', at: 0 }
/**
 * What JANSETU last said aloud. On a speakerphone the microphone hears it and
 * the recogniser transcribes it, which would start another turn from our own
 * words — an endless echo. Anything the app said itself is ignored.
 */
let lastSpoken = { text: '', at: 0 }
/**
 * How the current turn began. A typed turn must not reopen the microphone:
 * doing so made the app re-listen after every typed answer and pick its own
 * voice back up, which is why typing produced the same audio on repeat.
 */
let turnOrigin: 'voice' | 'text' = 'voice'

export function bindNavigate(fn: (to: string) => void): void {
  navigate = fn
}

function normaliseSpeech(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** True when a transcript is really the app's own voice coming back. */
function isSelfEcho(text: string): boolean {
  if (!lastSpoken.text) return false
  // Only the tail of our own speech can be echoing right now.
  if (Date.now() - lastSpoken.at > 10000) return false
  const heard = normaliseSpeech(text)
  if (heard.length < 3) return false
  const spoken = normaliseSpeech(lastSpoken.text)
  return spoken.includes(heard)
}

function state() {
  return useConversation.getState()
}

function uiLang(): UiLang {
  return useSettings.getState().uiLang
}

function speechLang() {
  return useSettings.getState().speechLang
}

function dict() {
  // Spoken copy must match the speech language, not the interface language.
  // A Hinglish or English interface with Hindi speech would otherwise hand the
  // Hindi voice Roman text, which it reads as English mid-sentence.
  const speech = speechLang()
  if (speech.startsWith('hi')) return dictFor('hi')
  if (speech.startsWith('en')) return dictFor('en')
  return dictFor(uiLang())
}

/**
 * Greetings, acknowledgements and "can you hear me" checks are conversation,
 * not complaints. Answering them with "what exactly is the issue — garbage,
 * water, streetlight?" is what made the app look broken.
 */
const CONVERSATIONAL =
  /\b(hello|hi|hey|namaste|namaskar|good morning|good evening|good night|can you hear me|can you hear|are you there|are you listening|are you working|test|testing|thanks|thank you|dhanyavaad|shukriya|okay|ok)\b/i

/**
 * A question about the microphone or the assistant itself ("can you hear my
 * voice", "are you listening?") is never a complaint, even when it happens to
 * contain a word from the category lexicon. These win over the problem-term
 * veto below — without that, "Can you hear my voice" was filed as a civic
 * issue and the app answered with a category prompt.
 */
const META_QUESTION =
  /\b(can you hear|do you hear|can you hear me|are you listening|are you there|are you working|can you understand)\b/i
const META_QUESTION_HI =
  /(क्या आप (मुझे|मेरी आवाज़|मेरा|ये|यह) ?(सुन|सुनाई)|सुन (सकते|रहे हैं)|आवाज़ (सुनाई|आ रही|रही है)|टेस्ट)/i
/**
 * Romanised Hindi, which is how most people actually speak to this app.
 * The recogniser stretches vowels ("Kyaa", "Awaaz", "Sun Par Hai"), so the text
 * is collapsed before matching — `kyaa` must not defeat `kya`.
 */
function collapseRepeats(text: string): string {
  return text.toLowerCase().replace(/([a-z\u0900-\u097F])\1+/g, '$1')
}

/**
 * Romanised Hindi carries no Devanagari to detect, so fall back to the function
 * words that only appear in Hindi speech. Without this, "kya aap meri aawaz sun
 * paa rahe hai" was answered in English.
 */
const HINDI_WORD =
  /\b(kya|kyun|kaise|kahan|kab|aap|meri|mera|mere|mujhe|humara|hain|hai|nahi|nahin|par|aur|sun|rahi|rahe|paani|kitna|yeh|woh|acha|theek|ghar|bahar|kachra|kooda|safai|bijli)\b/i

const QUESTION_WORD = /\b(kya|kyun|kaise|kab|kahan|can|do|does|are|is|what|where|when|why|how)\b/i
const HEAR_WORD = /\b(sun|suna|sunna|samajh|samajhna|suk|par|rahe|rahi)\b/i
const VOICE_WORD = /\b(awaz|avaz|आवाज़|आवाज)\b/i
const META_QUESTION_ROMAN = /\b(kya|kyun|kaise)\b[\s\S]{0,50}\b(sun|suna|sunna|samajh|samajhna|suk)\b/i

/** True for "can you hear my voice" in English, Devanagari or romanised Hindi. */
function isMetaQuestion(text: string): boolean {
  if (META_QUESTION.test(text) || META_QUESTION_HI.test(text)) return true
  const t = collapseRepeats(text)
  if (META_QUESTION_ROMAN.test(t)) return true
  // A question that mentions the voice and a hearing verb is about the app, not
  // about a civic problem.
  return VOICE_WORD.test(t) && HEAR_WORD.test(t) && QUESTION_WORD.test(t)
}

function hasProblemTerm(text: string): boolean {
  const lower = text.toLowerCase()
  return Object.values(CATEGORY_LEXICON).some((terms) =>
    terms.some((entry) => lower.includes(entry.term.toLowerCase())),
  )
}

function isConversational(text: string): boolean {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length > 10) return false
  if (isMetaQuestion(text)) return true
  // Any question that names no problem from the lexicon is a conversation turn.
  // Without this, an unrecognised question ("Kyaa aap meri Awaaz Sun Par Hai")
  // reached the model, which invented a streetlight complaint from nothing.
  if (QUESTION_WORD.test(collapseRepeats(text)) && !hasProblemTerm(text)) return true
  if (!CONVERSATIONAL.test(text)) return false
  // A real problem report always names something from the category lexicon.
  return !hasProblemTerm(text)
}

/** The language epoch the in-flight extraction was captured under. */
let extractionEpoch = useSettings.getState().languageEpoch

function stopLevels() {
  levelSession?.stop()
  levelSession = null
  useAudioLevel.getState().setLevel(0)
}

function stopAsr() {
  asrSession?.stop()
  asrSession = null
  recorderSession?.stop()
  recorderSession = null
  streamSession?.abort()
  streamSession = null
}

export function stopEverything(): void {
  stopAsr()
  stopLevels()
  cancelSpeech()
}

/** Stops capture but lets a spoken sentence finish across a route change. */
export function stopCapture(): void {
  stopAsr()
  stopLevels()
}

/** Spoken summary of what was understood, used right before clarifying. */
function summarize(extraction: Extraction): string {
  const cat = CATEGORY_LABEL[extraction.category][uiLang()]
  const parts = [cat]
  if (extraction.location) parts.push(extraction.location)
  if (extraction.durationDays) {
    parts.push(forPastDuration(extraction.durationDays, uiLang()).replace(/^for the past /, '').replace(/^पिछले /, '').replace(/ से$/, ''))
  }
  return parts.join(' · ')
}

export async function beginListening(): Promise<void> {
  turnOrigin = 'voice'
  if (!isSecureContextOk()) {
    state().setError('insecure')
    return
  }
  // Web Speech is absent in WKWebView (the packaged iOS app). When ElevenLabs
  // is configured, record a clip and transcribe it server-side instead — voice
  // then works in the native shell rather than reporting "unavailable".
  // The packaged iOS app runs in WKWebView, whose SpeechRecognition does not
  // track real microphone input — it returns a canned transcript that never
  // changes. Prefer recording + server-side transcription whenever we are in the
  // native shell, and keep Web Speech for real browsers.
  const native = Capacitor.isNativePlatform()
  // The startup probe can fail on a cold launch, and a bundled app may reach
  // the API a moment later. Retry once before telling the citizen voice is
  // unavailable — a transient miss must not disable the microphone.
  if (!isElevenLabsActive()) await loadVoiceConfig()
  const useWebSpeech = isAsrSupported() && !native
  // Speech-to-text is Whisper's: record with MediaRecorder and transcribe the
  // clip. The on-device recogniser remains the fallback when no key is set.
  const useRecorder = isRecorderSupported() && isSttConfigured() && !isAsrSupported()
  // With no transcription service reachable, fall back to the device's own
  // recogniser so a packaged app can still take a spoken turn offline.
  const useNativeAsr = native && !useRecorder && isNativeAsrSupported()
  // Realtime streaming wins when a backend is configured: genuine partials
  // while the citizen speaks. The REST segment recorder is the fallback.
  const useStreaming = Boolean(API_BASE) && isStreamingSupported() && !useWebSpeech
  if (!useWebSpeech && !useRecorder && !useNativeAsr && !useStreaming) {
    // Distinguish "this browser cannot record" from "the voice service could
    // not be reached", so the message tells the citizen what to do next.
    state().setError(isRecorderSupported() || isNativeAsrSupported() ? 'voiceUnavailable' : 'micUnavailable')
    return
  }

  stopEverything()
  const store = state()
  store.setError(null)
  store.setPhase('listening')
  store.setInterim('')

  const epoch = useSettings.getState().languageEpoch
  const switched = epoch !== extractionEpoch
  extractionEpoch = epoch

  // A language switch invalidates the captured speech language: keep the
  // transcript but let the next listen re-detect in the new language.
  const lang = switched ? speechLang() : (store.extraction?.speechLang ?? speechLang())

  // No second capture stream for the meter. The recorder and the native
  // recogniser both expose their own level, and opening another getUserMedia
  // while Web Speech holds the mic is what produced "microphone is busy" on
  // machines that refuse a shared device. The orb falls back to its CSS pulse.

  const beginRecorderTurn = () => {
    recorderSession = startRecorderAsr({
      lang,
      // A citizen pauses mid-sentence; cutting at 2.2s clipped words. Give the
      // clip room to breathe — the silence check still ends the turn.
      silenceMs: 3200,
      onLevel: (level) => useAudioLevel.getState().setLevel(level),
      handlers: {
        onInterim: (text) => {
          if (useConversation.getState().phase === 'listening') {
            useConversation.getState().setInterim(text)
          }
        },
        onFinal: (text) => {
          pendingFinal = text
        },
        onError: (code) => {
          logLine(`ERR(recorder): ${code}`)
          if (code === 'empty') return
          stopLevels()
          // Say what actually happened — a bare "something went wrong" gives
          // the citizen nothing they can act on.
          const key =
            code === 'denied'
              ? 'micDenied'
              : code === 'unavailable'
                ? 'micNotFound'
                : code === 'busy'
                  ? 'micBusy'
                  : code === 'network'
                    ? 'noNetwork'
                    : 'generic'
          state().setError(key, code)
        },
        onEnd: (reason) => {
          stopLevels()
          recorderSession = null
          const text = pendingFinal.trim()
          pendingFinal = ''
          if (useConversation.getState().phase !== 'listening') return
          if (reason === 'error') return
          if (!text || isSelfEcho(text)) {
            if (useConversation.getState().errorKey === null) {
              state().setPhase('idle')
              state().setInterim('')
            }
            return
          }
          void ingest(text)
        },
      },
    })
  }

  // If capture never actually starts (mic still releasing from the previous
  // turn), do not leave the UI on "tap to finish" forever.
  window.setTimeout(() => {
    if (useConversation.getState().phase !== 'listening') return
    if (recorderSession || streamSession || asrSession || levelSession) return
    state().setPhase('idle')
    state().setInterim('')
    logLine('LISTEN: no capture started — reset to idle')
  }, 4000)

  if (useStreaming) {
    streamSession = startStreamingAsr({
      lang,
      mode: 'codemix',
      onLevel: (level) => useAudioLevel.getState().setLevel(level),
      handlers: {
        onStart: () => {},
        onInterim: (text) => {
          if (useConversation.getState().phase === 'listening') {
            useConversation.getState().setInterim(text)
          }
        },
        onFinal: (text) => {
          pendingFinal = text
        },
        onError: (code) => {
          // A socket that cannot open is not the end: the REST segment path
          // still works, so take the turn there.
          if (code === 'network') {
            streamSession = null
            logLine('STREAM: falling back to REST segments')
            beginRecorderTurn()
            return
          }
          state().setError(code === 'denied' ? 'micDenied' : code === 'unavailable' ? 'micNotFound' : 'generic', code)
        },
        onEnd: (reason) => {
          streamSession = null
          const text = pendingFinal.trim()
          pendingFinal = ''
          if (useConversation.getState().phase !== 'listening') return
          if (reason === 'error') return
          if (!text || isSelfEcho(text)) {
            if (useConversation.getState().errorKey === null) {
              state().setPhase('idle')
              state().setInterim('')
            }
            return
          }
          void ingest(text)
        },
      },
    })
    return
  }

  if (useRecorder) {
    beginRecorderTurn()
    return
  }

  const asrHandlers: AsrHandlers = {
    onInterim: (text) => {
      if (useConversation.getState().phase === 'listening') {
        useConversation.getState().setInterim(text)
      }
    },
    onFinal: (text) => {
      pendingFinal = text
    },
    onError: (code, detail) => {
      logLine(`ERR(asr): ${code}${detail ? ` — ${detail}` : ''}`)
      // Chrome's recogniser fails with network/service errors when it cannot
      // reach its speech service. The ElevenLabs recorder still works, so take
      // the turn there instead of dead-ending on an error.
      if (
        (code === 'network' || code === 'unavailable') &&
        !recorderSession &&
        isRecorderSupported() &&
        isSttConfigured()
      ) {
        asrSession?.abort()
        asrSession = null
        logLine('ERR(asr): falling back to the recorder')
        beginRecorderTurn()
        return
      }
      if (code === 'no-speech') return
      stopLevels()
      const key =
        code === 'denied'
          ? 'micDenied'
          : code === 'unavailable'
            ? 'micNotFound'
            : code === 'busy'
              ? 'micBusy'
              : 'generic'
      state().setError(key, code, detail ?? null)
    },
    onEnd: (reason) => {
      stopLevels()
      const text = pendingFinal.trim()
      pendingFinal = ''
      if (useConversation.getState().phase !== 'listening') return
      if (reason === 'error') return
      if (!text || isSelfEcho(text)) {
        if (useConversation.getState().errorKey === null) {
          state().setPhase('idle')
          state().setInterim('')
        }
        return
      }
      void ingest(text)
    },
  }

  if (useNativeAsr) {
    asrSession = startNativeAsr({
      lang,
      handlers: {
        ...asrHandlers,
        onLevel: (level) => useAudioLevel.getState().setLevel(level),
      },
    })
    return
  }

  asrSession = startAsr({ lang, handlers: asrHandlers })
}

export function finishListening(): void {
  stopAsr()
}

/** Runs one utterance through the pipeline. Used by voice, typing and chips. */

/** Yes/no answers to "should I register this?" in English and romanised Hindi. */
const AFFIRM = /^(\s*(haan|han|ha|hmm|yes|yeah|yep|sahi|theek|thik|ok|okay|kar do|kardo|kar dein|register|submit|haan karo)\b)/i
const DENY = /^(\s*(nahi|nahin|no|not|mat|rehne|rehne do|cancel|ruko|wait|theek nahi)\b)/i

export async function ingest(rawText: string): Promise<void> {
  const text = rawText.trim()
  if (!text) return
  logLine(`SAID: ${text}`)

  // A pending channel choice is answered before anything else.
  if (state().pendingChoice) {
    const choice = parseChannelChoice(text)
    if (choice) {
      logLine(`CHOICE: ${choice}`)
      await dispatchChannel(choice)
      return
    }
    state().setPendingChoice(false)
    logLine('CHOICE: not understood — asking again')
  }

  // Answers given during a conversational turn still update the structured
  // complaint state (provider, consumer number, amounts).
  const chatFields = extractFields(text, state().fields)
  state().setFields(chatFields)

  // A direct answer to the question we just asked is the answer, even when it
  // names no problem ("teen din", "3 days"). Otherwise the hard gate below
  // reads it as conversation and the turn never advances.
  const current = state()
  if (current.question === 'duration' && current.extraction && !current.extraction.durationDays) {
    const digits = text.match(/\d+/)
    const words = /teen|three|3/.test(text.toLowerCase()) ? 3 : null
    const days = digits ? Number(digits[0]) : words
    if (days) {
      const merged = { ...current.extraction, durationDays: days }
      current.setExtraction(merged, computeMissing(merged))
      current.setTranscript(current.transcript ? `${current.transcript} ${text}`.trim() : text)
      logLine(`DURATION: ${days}`)
      await researchAndOffer(merged)
      return
    }
  }

  // A pending confirmation is answered first: yes drafts it, anything else is
  // treated as a correction and the conversation continues.
  if (state().pendingConfirm) {
    const pending = state().extraction
    if (pending && AFFIRM.test(text)) {
      state().setPendingConfirm(false)
      logLine('CONFIRM: yes')
      await finalize(pending, state().transcript || text)
      return
    }
    state().setPendingConfirm(false)
    logLine(`CONFIRM: not yet — ${DENY.test(text) ? 'denied' : 'correcting'}`)
  }

  // A recogniser annotation ("[बीप की आवाज़]") is not a citizen's words. Never
  // let it become a draft, a complaint or a turn.
  if (isNonSpeechTranscript(text)) {
    state().setInterim('')
    if (state().phase === 'listening') state().setPhase('idle')
    return
  }

  // A recogniser that re-emits, or a double onEnd, must not re-run the same turn.
  const now = Date.now()
  if (text === lastIngest.text && now - lastIngest.at < 4000) {
    return
  }
  lastIngest = { text, at: now }

  // Conversation first: a greeting gets an answer, not a category demand.
  // Decide first: talking vs doing, and through which channel. The heuristic is
  // only the fallback when the decider cannot be reached.
  const thread = state()
    .turns.slice(-6)
    .map((turn) => `${turn.role === 'user' ? 'Citizen' : 'Assistant'}: ${turn.text}`)
    .join('\n')
  // Fallback only. A citizen already in a conversation must not be handed a
  // draft because the routing call timed out: stay conversational unless the
  // sentence actually names a problem.
  const previousRoute = state().route
  const fallbackMode: 'conversation' | 'action' =
    isConversational(text) || (previousRoute?.mode === 'conversation' && !hasProblemTerm(text))
      ? 'conversation'
      : 'action'

  // Hard gate: a sentence that names no problem is conversation, whatever the
  // model thinks. Without this a bare follow-up ("front of my house") was read
  // as a fresh complaint and turned into a draft.
  const route = hasProblemTerm(text)
    ? await decideRoute(text, thread || undefined, { mode: fallbackMode })
    : {
        mode: 'conversation' as const,
        channel: 'none' as const,
        needsUserInput: false,
        confidence: 1,
        source: 'fallback' as const,
      }
  state().setRoute(route)
  logLine(`ROUTE: ${route.mode}/${route.channel} src=${route.source} conf=${route.confidence.toFixed(2)}`)

  if (route.mode === 'conversation') {
    // Answer in the language the citizen actually spoke, not the interface
    // language and not the configured speech language — a Hindi question must
    // not get an English reply just because the setting says en-IN.
    const spoken = speechLang()
    const replyLang: UiLang =
      /[\u0900-\u097F]/.test(text) || HINDI_WORD.test(collapseRepeats(text)) ? 'hi' : 'en'
    // Answer the actual question; the canned line is only a fallback. A model
    // that repeats its previous line verbatim is a loop, not an answer — drop
    // it rather than speaking the same sentence again.
    const previousReply = [...state().turns].reverse().find((turn) => turn.role === 'assistant')?.text
    const generated = await conversationalReply(text, thread || undefined, replyLang)
    const reply =
      generated && generated.trim() !== previousReply?.trim()
        ? generated
        : dictFor(replyLang).conversational.reply
    state().addTurn('user', text)
    state().addTurn('assistant', reply)
    state().setInterim('')
    // Hold the speaking state so the orb animates and the label changes while
    // the reply is actually playing, instead of showing "Tap to speak".
    logLine(`REPLY: ${reply}`)
    state().setPhase('clarifying')
    // Do not await: if playback never reports completion the phase would stay
    // "speaking" and the orb would ignore every later tap.
    const backToIdle = () => {
      if (useConversation.getState().phase === 'clarifying') state().setPhase('idle')
      // Keep the conversation going without another tap — but never while the
      // reply is still audible, or the mic records the assistant's own voice
      // and the turn is discarded as an echo.
      if (turnOrigin === 'text' || useConversation.getState().phase !== 'idle') return
      const resume = (attempt: number) => {
        if (useConversation.getState().phase !== 'idle') return
        if ((isSarvamSpeaking() || isElevenLabsSpeaking()) && attempt < 8) {
          window.setTimeout(() => resume(attempt + 1), 400)
          return
        }
        window.setTimeout(() => void beginListening(), 500)
      }
      resume(0)
    }
    void speak(reply, { lang: spoken, rate: useSettings.getState().voiceSpeed, onEnd: backToIdle })
    window.setTimeout(backToIdle, 10000)
    return
  }

  const store = state()
  stopAsr()
  stopLevels()

  store.addTurn('user', text)
  store.setInterim('')
  store.setPhase('processing')

  const previous = store.extraction ?? emptyExtraction(speechLang())
  // Recent turns give the model the thread, so "what about yesterday" resolves
  // against what was already said instead of being read as a fresh complaint.
  const context = store.turns
    .slice(-6)
    .map((turn) => `${turn.role === 'user' ? 'Citizen' : 'Assistant'}: ${turn.text}`)
    .join('\n')
  const result = await analyzeInput(text, { speechLang: previous.speechLang, context })
  const merged = mergeExtractions(previous, result.extraction)

  // If we just asked "which area is this?", the answer *is* the location —
  // whatever words the citizen used. Taking them at their word is the honest
  // reading; inventing one from a sentence is not.
  // The onboarding already saved the citizen's home area. Use it instead of
  // asking for an address they have already given.
  if (!merged.location) {
    const home = usePlaces.getState().places.find((place) => place.isDefault) ?? usePlaces.getState().places[0]
    if (home?.locality) {
      merged.location = home.locality
      merged.locationConfidence = 0.6
    }
  }

  const askedFor = store.question
  if (askedFor === 'location' && (!merged.location || merged.locationConfidence < 0.55)) {
    const cleaned = text.replace(/[.,।!?]+$/g, '').trim()
    if (cleaned) {
      merged.location = cleaned
      merged.locationConfidence = 0.8
    }
  }
  // A fresh complaint must not inherit the previous one's transcript, or the
  // citizen's words appear twice on the understanding screen.
  const livePhase = useConversation.getState().phase
  const priorTranscript = livePhase === 'idle' || livePhase === 'error' ? '' : store.transcript
  const transcript = priorTranscript ? `${priorTranscript} ${text}`.trim() : text

  store.setTranscript(transcript)
  const mergedMissing = computeMissing(merged)
  store.setExtraction(merged, mergedMissing)
  const nextFields = extractFields(text, store.fields)
  store.setFields(nextFields)
  logLine(`FIELDS: ${describeFields(nextFields) || 'none yet'}`)

  await new Promise((resolve) => window.setTimeout(resolve, 420))

  // Read `asked` from the live store, not the snapshot captured at the top of
  // this turn — the snapshot is stale, which let the same field be asked again
  // and replayed identical audio.
  const asked = useConversation.getState().asked
  const queue = mergedMissing.filter((field) => !asked.includes(field))

  // A field is ever asked at most once. When nothing new is missing the turn
  // ends, so the loop provably terminates instead of repeating a question.
  if (queue.length > 0) {
    await ask(queue[0], merged)
    return
  }

  if (!merged.location) {
    // Never dead-end a problem statement: research can still identify the
  // authority, and the channel step asks for the area if it is needed.
    await researchAndOffer(merged)
    return
  }

  // Find out who can actually fix this before drafting anything.
  await researchAndOffer(merged)
  return
}

/** Channel the citizen picked: email, the authority's portal, or both. */
export type ChannelChoice = 'mail' | 'portal' | 'both'

/** Understands "mail", "portal", "both" in English and romanised Hindi. */
function parseChannelChoice(text: string): ChannelChoice | null {
  const value = text.toLowerCase()
  const wantsMail = /\b(mail|email|ईमेल|ई-मेल|mail karo|mail bhejo)\b/.test(value)
  const wantsPortal = /\b(portal|website|site|platform|पोर्टल|portal par|portal kholo)\b/.test(value)
  const wantsBoth = /\b(both|dono|donon|both karo|dono karo|email bhi portal bhi)\b/.test(value)
  if (wantsBoth || (wantsMail && wantsPortal)) return 'both'
  if (wantsMail) return 'mail'
  if (wantsPortal) return 'portal'
  return null
}

/** Speaks the research finding, then asks mail / portal / both. */
async function researchAndOffer(extraction: Extraction): Promise<void> {
  const store = state()
  const d = dict()

  store.setPhase('processing')
  await speak(d.tts.checking, { lang: extraction.speechLang, rate: useSettings.getState().voiceSpeed })

  const result = await researchAuthority(extraction)
  store.setResearch(result)
  logLine(`RESEARCH: ${result.authority} | verified=${result.verified} | portal=${result.portalUrl ?? '-'} | email=${result.email ?? '-'}`)

  const finding = result.verified ? d.tts.foundAuthority(result.authority) : d.tts.unknownAuthority
  const spoken = `${finding} ${d.tts.chooseChannel}`

  store.addTurn('assistant', spoken)
  store.setPendingChoice(true)
  store.setPendingConfirm(false)
  store.setQuestion(null, store.asked)
  store.setPhase('clarifying')

  // The three channels are rendered inline on the review screen. Navigating to
  // a separate route remounted the app and dropped the in-memory conversation.

  lastSpoken = { text: spoken, at: Date.now() }
  await speak(spoken, { lang: extraction.speechLang, rate: useSettings.getState().voiceSpeed })

  if (useConversation.getState().phase !== 'clarifying') return
  if (turnOrigin === 'text') return
  await beginListening()
}

/** Opens the portal / email / both step on demand (review screen button). */
export function offerChannel(): void {
  const store = state()
  if (!store.extraction) return
  store.setPendingChoice(true)
  store.setPendingConfirm(false)
}

/** Carries out the chosen channel and records the draft. */
export async function dispatchChannel(choice: ChannelChoice): Promise<void> {
  const store = state()
  const extraction = store.extraction
  store.setPendingChoice(false)
  if (!extraction) return

  const draft = draftFromExtraction(extraction, store.transcript)
  if (draft && !store.draft) {
    const complaint = useComplaints.getState().createAwaitingApproval(draft)
    store.setDraft(draft, complaint.id)
  }

  const research = store.research
  const d = dict()

  if (choice === 'mail' || choice === 'both') {
    const to = research?.email ?? ''
    const subject = draft ? `${draft.problem} — ${draft.location}` : d.tts.checking
    // The composer opens with the whole draft, not just the description, so the
    // citizen can send it as-is or edit it in Gmail / Mail.
    const lines = [
      describeFields(store.fields),
      draft?.problem ? `${draft.problem}${draft.location ? ` — ${draft.location}` : ''}` : '',
      draft?.description ?? '',
      draft?.durationDays ? `Duration: ${draft.durationDays} day(s)` : '',
    ].filter(Boolean)
    const body = lines.join('\n\n')
    const href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    logLine(`MAIL: to=${to || 'unaddressed'}`)
    try {
      window.location.href = href
    } catch {
      logLine('MAIL: could not open the composer')
    }
  }

  if (choice === 'portal' || choice === 'both') {
    const url = research?.portalUrl
    if (url) {
      logLine(`PORTAL: ${url}`)
      try {
        await Browser.open({ url, presentationStyle: 'popover' })
      } catch {
        logLine('PORTAL: could not open the browser')
      }
    } else {
      logLine('PORTAL: no official page found')
    }
  }

  store.setPhase('ready')
  store.addTurn('assistant', d.tts.readyToSend)
}

/** Speaks a clarifying question, then reopens the microphone hands-free. */
async function ask(field: MissingField, extraction: Extraction): Promise<void> {
  const store = state()
  const d = dict()
  const question = d.clarify[field]

  const current = useConversation.getState()
  store.setQuestion(field, [...current.asked, field])
  store.setPhase('clarifying')

  const lead = d.tts.gotIt(summarize(extraction))
  const spoken = `${lead} ${question}`
  store.addTurn('assistant', spoken)

  const speed = useSettings.getState().voiceSpeed
  lastSpoken = { text: spoken, at: Date.now() }
  await speak(spoken, { lang: extraction.speechLang, rate: speed })

  if (useConversation.getState().phase !== 'clarifying') return
  // Typed turns stay on screen: the citizen types the answer or taps the mic.
  if (turnOrigin === 'text') return
  await beginListening()
}

/**
 * Re-asks the pending clarification in the new language. Called when the user
 * switches language mid-flow: queued speech is cut, the captured speech
 * language is dropped, and the current question is spoken again.
 */
export async function restartTurnForLanguage(): Promise<void> {
  const store = state()
  const current = useConversation.getState()

  stopEverything()
  extractionEpoch = useSettings.getState().languageEpoch

  if (current.extraction) {
    store.setExtraction({ ...current.extraction, speechLang: speechLang() }, current.missing)
  }

  if (current.phase !== 'clarifying' || !current.question) return

  const d = dict()
  const question = d.clarify[current.question]
  const spoken = `${d.tts.gotIt(summarize(current.extraction!))} ${question}`
  store.addTurn('assistant', spoken)

  const speed = useSettings.getState().voiceSpeed
  lastSpoken = { text: spoken, at: Date.now() }
  await speak(spoken, { lang: speechLang(), rate: speed })

  if (useConversation.getState().phase !== 'clarifying') return
  await beginListening()
}

async function finalize(extraction: Extraction, transcript: string): Promise<void> {
  const store = state()
  const draft = draftFromExtraction(extraction, transcript)
  if (!draft) {
    store.setError('emptySpeech')
    return
  }

  // The record is created in `awaiting_approval` — never submitted — so an
  // abandoned conversation lands in "Waiting for your yes" rather than vanishing,
  // and nothing reaches a department without consent.
  const complaint = useComplaints.getState().createAwaitingApproval(draft)
  store.setDraft(draft, complaint.id)
  store.setQuestion(null, store.asked)
  store.setPhase('ready')

  const d = dict()
  store.addTurn('assistant', d.tts.readyToSend)
  void speak(d.tts.readyToSend, {
    lang: extraction.speechLang,
    rate: useSettings.getState().voiceSpeed,
  })

  navigate?.('/understand')
}

/** Text fallback and suggestion chips share this entry point. */
export function ingestText(text: string): void {
  turnOrigin = 'text'
  const store = state()
  if (store.phase === 'idle' || store.phase === 'error') {
    store.setError(null)
    store.setPhase('processing')
  }
  void ingest(text)
}

/** Starts a fresh conversation seeded with an example utterance. */
export function startWith(text?: string): void {
  const store = state()
  stopEverything()
  store.reset()
  store.setPhase(text ? 'processing' : 'listening')
  if (text) {
    void ingest(text)
  } else {
    void beginListening()
  }
}

export function cancelConversation(): void {
  stopEverything()
  const store = state()
  if (store.phase !== 'ready' && store.phase !== 'submitting') {
    store.reset()
  } else {
    store.setPhase('idle')
  }
}

export function resetConversation(): void {
  stopEverything()
  state().reset()
}

/** Replays a step of the timeline aloud. */
export function speakStatus(text: string): Promise<void> {
  return speak(text, {
    lang: speechLang(),
    rate: useSettings.getState().voiceSpeed,
  })
}

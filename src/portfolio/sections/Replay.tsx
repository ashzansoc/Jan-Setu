import { useEffect, useRef, useState } from 'react'
import {
  IconPlayerPlay,
  IconPlayerPause,
  IconReceipt,
  IconShare,
  IconVolume,
} from '@tabler/icons-react'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'

interface ReplayStep {
  title: string
  hi: string
  color: string
  narration: string
}

const STEPS: ReplayStep[] = [
  { title: 'Request', hi: 'अनुरोध', color: '#ff762f', narration: 'You spoke for twenty seconds about a blocked drain near Central Market.' },
  { title: 'Understood', hi: 'समझा', color: '#ff8a3d', narration: 'Jansetu understood: a drainage complaint, waterlogging, high urgency, child safety.' },
  { title: 'Location', hi: 'स्थान', color: '#f45162', narration: 'Location captured: Central Market, Lajpat Nagar, New Delhi.' },
  { title: 'Department', hi: 'विभाग', color: '#34349b', narration: 'Mapped to the Delhi Jal Board, the authority for this issue.' },
  { title: 'Generated', hi: 'तैयार', color: '#6f5bd0', narration: 'A structured complaint was generated in your own words.' },
  { title: 'Consent', hi: 'अनुमति', color: '#16a477', narration: 'The text was read back to you, and you approved it.' },
  { title: 'Filed', hi: 'दर्ज', color: '#0ea5a5', narration: 'Filed through the connector. Reference D J B dash 2026 dash 114207.' },
  { title: 'Receipt', hi: 'रसीद', color: '#c2410c', narration: 'A receipt with the reference and its provenance. This record is simulated, not an official confirmation.' },
]

const LANGUAGES = [
  { id: 'hi', label: 'हिंदी' },
  { id: 'en', label: 'English' },
  { id: 'bn', label: 'বাংলা' },
] as const

type LangId = (typeof LANGUAGES)[number]['id']

function speak(text: string, lang: LangId) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang === 'hi' ? 'hi-IN' : lang === 'bn' ? 'bn-IN' : 'en-IN'
  u.rate = 0.98
  window.speechSynthesis.speak(u)
}

export function Replay() {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [lang, setLang] = useState<LangId>('hi')
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  const playFrom = (i: number) => {
    setActive(i)
    setPlaying(true)
    speak(STEPS[i].narration, lang)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (i + 1 < STEPS.length) playFrom(i + 1)
      else setPlaying(false)
    }, 3600)
  }

  const toggle = () => {
    if (playing) {
      setPlaying(false)
      if (timer.current) window.clearTimeout(timer.current)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    } else {
      playFrom(active)
    }
  }

  const step = STEPS[active]
  const progress = ((active + 1) / STEPS.length) * 100

  return (
    <section id="replay" className="relative scroll-mt-24 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Signature feature"
          title={
            <>
              Voice Action Replay — <span className="text-[color:var(--pf-coral)]">trust, made audible.</span>
            </>
          }
          lede="Every step is a visual and audible timeline, in the citizen's own language. Tap any stage to hear exactly what the system did — nothing hidden, nothing assumed."
        />

        <Reveal className="mt-14 overflow-hidden rounded-[32px] border border-[color:var(--pf-line)] bg-white shadow-[0_40px_80px_-40px_rgba(23,23,29,0.3)]">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            {/* Player */}
            <div className="relative flex flex-col justify-between bg-[color:var(--pf-ink)] p-7 text-[color:var(--pf-ivory)] sm:p-9">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-white/70">
                    <IconVolume size={14} stroke={2.2} /> Now playing
                  </span>
                  <div className="flex gap-1 rounded-full bg-white/10 p-1">
                    {LANGUAGES.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLang(l.id)}
                        aria-pressed={lang === l.id}
                        className={`rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                          lang === l.id ? 'bg-white text-[color:var(--pf-ink)]' : 'text-white/60'
                        } ${l.id === 'hi' ? 'deva' : ''}`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div key={active} className="animate-pop mt-8">
                  <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-white/50">
                    Step {active + 1} of {STEPS.length} · <span className="deva">{step.hi}</span>
                  </p>
                  <h3 className="pf-display mt-2 text-[34px] leading-none">{step.title}</h3>
                  <p className="mt-4 max-w-sm text-[15.5px] leading-relaxed text-white/75">{step.narration}</p>
                </div>
              </div>

              {/* waveform + controls */}
              <div className="mt-8">
                <div className="flex h-12 items-end gap-1" aria-hidden>
                  {Array.from({ length: 48 }).map((_, i) => {
                    const h = 20 + Math.abs(Math.sin(i * 0.6)) * 80
                    const passed = (i / 48) * 100 <= progress
                    return (
                      <span
                        key={i}
                        className="flex-1 rounded-full transition-colors"
                        style={{
                          height: `${h}%`,
                          background: passed ? step.color : 'rgba(255,255,255,0.16)',
                        }}
                      />
                    )
                  })}
                </div>
                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={toggle}
                    className="inline-flex size-12 items-center justify-center rounded-full bg-[color:var(--pf-ivory)] text-[color:var(--pf-ink)] transition-transform active:scale-95"
                    aria-label={playing ? 'Pause replay' : 'Play replay'}
                  >
                    {playing ? <IconPlayerPause size={20} stroke={2.4} /> : <IconPlayerPlay size={20} stroke={2.4} />}
                  </button>
                  <div className="flex-1">
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${progress}%`, background: step.color }} />
                    </div>
                  </div>
                  <span className="tabular text-[13px] text-white/60">
                    {active + 1}/{STEPS.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-[color:var(--pf-ivory)] p-7 sm:p-9">
              <ol className="space-y-1">
                {STEPS.map((s, i) => {
                  const isActive = i === active
                  const done = i < active
                  return (
                    <li key={s.title}>
                      <button
                        type="button"
                        onClick={() => playFrom(i)}
                        className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          isActive ? 'bg-white shadow-sm' : 'hover:bg-white/60'
                        }`}
                      >
                        <span
                          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                          style={{ background: done || isActive ? s.color : 'var(--pf-line-strong,#e7e1da)' }}
                        >
                          {done ? '✓' : i + 1}
                        </span>
                        <span className="flex-1">
                          <span className={`block text-[14.5px] font-semibold ${isActive ? 'text-[color:var(--pf-ink)]' : 'text-[color:var(--pf-ink-soft)]'}`}>
                            {s.title}
                          </span>
                        </span>
                        <span className="deva text-[12.5px] text-[color:var(--pf-muted)]">{s.hi}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[color:var(--pf-line)] pt-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--pf-peach)] px-3 py-1.5 text-[12.5px] font-semibold text-[color:var(--pf-coral)]">
                  <IconReceipt size={14} stroke={2.2} /> DJB-2026-114207
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--pf-line)] px-3 py-1.5 text-[12.5px] font-medium text-[color:var(--pf-muted)]">
                  <IconShare size={14} stroke={2.2} /> Share receipt
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--pf-success,#16a477)]/10 px-3 py-1.5 text-[12.5px] font-medium text-[color:var(--pf-success,#16a477)]">
                  Simulated · not official
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
import { useEffect, useRef, useState } from 'react'
import {
  IconPlayerPlay,
  IconPlayerPause,
  IconRefresh,
  IconArrowUpRight,
  IconHandClick,
  IconCheck,
} from '@tabler/icons-react'
import { DEMO_STEPS, type DemoStep } from '../pipeline'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'

const STAGE_MS = 4200

function Artifact({ step }: { step: DemoStep }) {
  const a = step.artifact
  switch (a.kind) {
    case 'transcript':
      return (
        <div className="rounded-2xl bg-[color:var(--pf-peach)] p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--pf-coral)]">
              {a.lang}
            </span>
            <span className="flex items-end gap-0.5" aria-hidden>
              {[10, 16, 8, 20, 12, 18, 9, 15].map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-[color:var(--pf-orange)]"
                  style={{ height: h, animation: `bar-bounce 1s ${i * 0.08}s ease-in-out infinite` }}
                />
              ))}
            </span>
          </div>
          <p className="text-[15px] leading-relaxed text-[color:var(--pf-ink)]">“{a.text}”</p>
        </div>
      )
    case 'slots':
      return (
        <div className="overflow-hidden rounded-2xl border border-[color:var(--pf-line)]">
          {a.rows.map(([k, v], i) => (
            <div
              key={k}
              className={`flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px] ${
                i % 2 ? 'bg-white' : 'bg-[color:var(--pf-peach)]/50'
              }`}
            >
              <span className="font-medium text-[color:var(--pf-muted)]">{k}</span>
              <span className="text-right font-semibold text-[color:var(--pf-ink)]">{v}</span>
            </div>
          ))}
        </div>
      )
    case 'question':
      return (
        <div className="rounded-2xl bg-[color:var(--pf-indigo)] p-4 text-white">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/70">Jansetu asks</p>
          <p className="mt-1.5 text-[15.5px] leading-relaxed">“{a.text}”</p>
        </div>
      )
    case 'plan':
      return (
        <ol className="space-y-1.5">
          {a.steps.map((s, i) => (
            <li key={s} className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-[13px] text-[color:var(--pf-ink)]">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[color:var(--pf-peach)] text-[11px] font-bold text-[color:var(--pf-coral)]">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      )
    case 'consent':
      return (
        <div className="rounded-2xl border-2 border-dashed border-[color:var(--pf-orange)]/50 bg-[color:var(--pf-peach)]/60 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--pf-coral)]">
            Read back · awaiting your yes
          </p>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[color:var(--pf-ink)]">{a.text}</p>
          <div className="mt-3 flex gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--pf-success,#16a477)] px-3 py-1.5 text-[12px] font-semibold text-white">
              <IconCheck size={13} stroke={3} /> Yes, send it
            </span>
            <span className="rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[color:var(--pf-muted)]">
              Not yet
            </span>
          </div>
        </div>
      )
    case 'receipt':
      return (
        <div className="rounded-2xl bg-[color:var(--pf-ink)] p-4 text-[color:var(--pf-ivory)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">Reference</p>
          <p className="tabular mt-1 text-[19px] font-semibold tracking-tight">{a.reference}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] text-white/80">
            <span className="size-1.5 rounded-full bg-[color:var(--pf-orange)]" />
            {a.source}
          </p>
        </div>
      )
    case 'timeline':
      return (
        <div className="flex flex-wrap gap-1.5">
          {a.steps.map((s, i) => (
            <span
              key={s}
              className="rounded-full px-2.5 py-1 text-[11.5px] font-medium"
              style={{
                background: i === a.steps.length - 1 ? 'var(--pf-peach)' : 'white',
                color: i === a.steps.length - 1 ? 'var(--pf-coral)' : 'var(--pf-ink-soft)',
                border: '1px solid var(--pf-line)',
              }}
            >
              {s}
            </span>
          ))}
        </div>
      )
  }
}

function Console({ index, playing }: { index: number; playing: boolean }) {
  const step = DEMO_STEPS[index]
  return (
    <div className="flex h-full flex-col rounded-3xl border border-[color:var(--pf-line)] bg-white/80 p-5 backdrop-blur sm:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`size-2 rounded-full ${playing ? 'bg-[color:var(--pf-success,#16a477)]' : 'bg-[color:var(--pf-muted)]'}`} />
          <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[color:var(--pf-muted)]">
            {playing ? 'Running' : 'Paused'} · step {index + 1}/{DEMO_STEPS.length}
          </span>
        </div>
        <span className="rounded-full bg-[color:var(--pf-peach)] px-2.5 py-1 text-[11.5px] font-bold text-[color:var(--pf-coral)]">
          {step.stage}
        </span>
      </div>

      <div className="mt-4 min-h-[132px]">
        <Artifact step={step} />
      </div>

      <div className="mt-4 rounded-xl bg-[color:var(--pf-ink)] px-3.5 py-2.5 font-mono text-[12px] text-[color:var(--pf-success,#3ddc97)]">
        <span className="text-white/40">›</span> {step.log}
      </div>

      <p className="mt-auto pt-4 text-[14px] leading-relaxed text-[color:var(--pf-ink-soft)]">
        {step.caption}
      </p>
    </div>
  )
}

export function LiveDemo() {
  const [mode, setMode] = useState<'auto' | 'try'>('auto')
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [progress, setProgress] = useState(0)
  const raf = useRef<number>(0)
  const start = useRef<number>(0)

  // Auto-advance loop.
  useEffect(() => {
    if (mode !== 'auto' || !playing) return
    start.current = performance.now() - progress * STAGE_MS
    const tick = (now: number) => {
      const p = Math.min(1, (now - start.current) / STAGE_MS)
      setProgress(p)
      if (p >= 1) {
        setIndex((i) => (i + 1) % DEMO_STEPS.length)
        setProgress(0)
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
    // progress intentionally excluded: we read it via ref to resume
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, playing, index])

  const reset = () => {
    setIndex(0)
    setProgress(0)
    setPlaying(true)
  }

  const jump = (i: number) => {
    setIndex(i)
    setProgress(0)
  }

  return (
    <section id="demo" className="relative scroll-mt-24 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Live · not a video"
          title={
            <>
              Watch it work — <span className="text-[color:var(--pf-coral)]">then drive it yourself.</span>
            </>
          }
          lede="This is the real pipeline, running in the page. Press play to watch a messy 20-second complaint become a verified receipt — or switch to the live app and file one with your own words."
        />

        {/* Mode switch */}
        <Reveal className="mt-10 flex justify-center">
          <div className="inline-flex rounded-full border border-[color:var(--pf-line)] bg-white/70 p-1 backdrop-blur">
            <button
              type="button"
              onClick={() => setMode('auto')}
              aria-pressed={mode === 'auto'}
              className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-colors ${
                mode === 'auto' ? 'bg-[color:var(--pf-ink)] text-[color:var(--pf-ivory)]' : 'text-[color:var(--pf-muted)]'
              }`}
            >
              Watch the flow
            </button>
            <button
              type="button"
              onClick={() => setMode('try')}
              aria-pressed={mode === 'try'}
              className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-colors ${
                mode === 'try' ? 'bg-[color:var(--pf-ink)] text-[color:var(--pf-ivory)]' : 'text-[color:var(--pf-muted)]'
              }`}
            >
              Try it yourself
            </button>
          </div>
        </Reveal>

        {/* Stage */}
        <Reveal className="pf-stage mt-8 rounded-[36px] p-5 shadow-[0_50px_100px_-40px_rgba(0,0,0,0.6)] sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-8">
            {/* Phone */}
            <div className="mx-auto w-full max-w-[320px]">
              <div className="pf-phone">
                <div className="pf-phone-notch" />
                <div className="pf-phone-screen aspect-[9/19] w-full bg-[color:var(--pf-ivory)]">
                  {mode === 'try' ? (
                    <iframe
                      key="live"
                      src="/app.html?demo=1"
                      title="Jansetu live app — try filing a complaint"
                      className="pf-phone-frame"
                      loading="eager"
                      allow="microphone; autoplay; clipboard-write"
                    />
                  ) : (
                    <div className="flex size-full flex-col bg-[color:var(--pf-ivory)]">
                      {/* faux status bar */}
                      <div className="flex items-center justify-between px-5 pb-1 pt-3 text-[11px] font-semibold text-[color:var(--pf-ink)]">
                        <span>9:41</span>
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-3 rounded-sm bg-[color:var(--pf-ink)]/70" />
                          <span className="h-2.5 w-3.5 rounded-sm border border-[color:var(--pf-ink)]/50" />
                        </span>
                      </div>
                      <div className="flex-1 overflow-hidden px-4 pb-4 pt-2">
                        <div key={index} className="animate-pop">
                          <Artifact step={DEMO_STEPS[index]} />
                        </div>
                      </div>
                      {/* home indicator */}
                      <div className="flex justify-center pb-2">
                        <span className="h-1 w-28 rounded-full bg-[color:var(--pf-ink)]/25" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {mode === 'try' && (
                <a
                  href="/app.html?demo=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white/10 px-4 py-2.5 text-[13px] font-semibold text-white/90 transition-colors hover:bg-white/20"
                >
                  Open full screen <IconArrowUpRight size={14} stroke={2.2} />
                </a>
              )}
            </div>

            {/* Console / controls */}
            <div className="flex flex-col">
              {mode === 'auto' ? (
                <>
                  <Console index={index} playing={playing} />
                  {/* progress + controls */}
                  <div className="mt-5">
                    <div className="flex gap-1.5">
                      {DEMO_STEPS.map((s, i) => (
                        <button
                          key={s.stage}
                          type="button"
                          onClick={() => jump(i)}
                          aria-label={`Go to step ${i + 1}: ${s.stage}`}
                          className="group relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"
                        >
                          <span
                            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--pf-orange)]"
                            style={{ width: i < index ? '100%' : i === index ? `${progress * 100}%` : '0%' }}
                          />
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPlaying((p) => !p)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-[color:var(--pf-ink)] transition-transform active:scale-95"
                      >
                        {playing ? <IconPlayerPause size={16} stroke={2.4} /> : <IconPlayerPlay size={16} stroke={2.4} />}
                        {playing ? 'Pause' : 'Play'}
                      </button>
                      <button
                        type="button"
                        onClick={reset}
                        className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white/20"
                      >
                        <IconRefresh size={16} stroke={2.2} /> Replay
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col justify-center rounded-3xl border border-white/10 bg-white/5 p-6 text-white sm:p-8">
                  <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">
                    <IconHandClick size={14} stroke={2.2} /> You are in control
                  </span>
                  <h3 className="pf-display mt-4 text-[26px] leading-tight sm:text-[30px]">
                    This is the actual app.
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-white/70">
                    Tap the mic and speak, or use <span className="font-semibold text-white">Type instead</span>.
                    The intent engine, clarification, consent gate and sandbox connector are all
                    the real thing — nothing here is a recording.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-[14px] text-white/80">
                    {[
                      'Speak in Hindi, English or Hinglish',
                      'Answer one clarifying question',
                      'Read the complaint back, then approve',
                      'Get a reference — labelled simulated',
                    ].map((t) => (
                      <li key={t} className="flex items-start gap-2.5">
                        <IconCheck size={16} stroke={3} className="mt-0.5 shrink-0 text-[color:var(--pf-orange)]" />
                        {t}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-6 text-[12.5px] text-white/50">
                    On desktop Chrome/Edge/Safari the mic works. Elsewhere, “Type instead” runs the identical pipeline.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
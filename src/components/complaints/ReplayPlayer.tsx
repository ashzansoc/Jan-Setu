import { IconInfoCircle, IconPlayerPause, IconPlayerPlay, IconTrash } from '@tabler/icons-react'
import type { Complaint } from '@/lib/complaints/types'
import { displayTitle, shortLocation } from '@/lib/complaints/display'
import { useDict, useUiLang } from '@/lib/i18n'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/cn'

const BAR_COUNT = 13
const BAR_HEIGHTS = [8, 20, 28, 16, 24, 28, 12, 20, 24, 16, 20, 12, 8]

/* The player is the one dark surface in the app. */
const TONE = 'bg-white/10'

function clock(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export interface PlayerProps {
  complaint: Complaint
  index: number
  playing: boolean
  elapsed: number
  total: number
  progress: number
  lang: 'hi' | 'en' | 'bn'
  speed: number
  onToggle: () => void
  onLang: (lang: 'hi' | 'en' | 'bn') => void
  onSpeed: () => void
  stepCount: number
}

/**
 * The hero player from the design: a dark card with the complaint identity, a
 * real play/pause over the narrated timeline, a played/unplayed waveform, and
 * per-replay language and speed controls.
 */
export function ReplayPlayer({
  complaint,
  index,
  playing,
  elapsed,
  total,
  progress,
  lang,
  speed,
  onToggle,
  onLang,
  onSpeed,
  stepCount,
}: PlayerProps) {
  const d = useDict()
  const uiLang = useUiLang()
  const playedBars = Math.round(progress * BAR_COUNT)
  const activeBar = Math.min(BAR_COUNT - 1, playedBars)

  return (
    <section
      className="rounded-panel bg-ink p-5 text-white shadow-[0_18px_40px_-20px_rgba(23,23,29,0.6)]"
      aria-label={d.replay.title}
    >
      <div className="mb-5 flex items-center gap-3.5">
        <span
          className={cn('flex size-11 shrink-0 items-center justify-center rounded-[12px]', TONE)}
          aria-hidden
        >
          <IconTrash className="size-5 text-orange-bright" stroke="currentColor" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[1rem] font-bold tracking-tight text-white">
            {displayTitle(complaint, uiLang)}
          </h2>
          <p className="mt-0.5 truncate text-[0.75rem] text-white/65">
            {shortLocation(complaint.location.label)}
            {complaint.reference ? ` · ${complaint.reference}` : ''}
          </p>
        </div>
        <Logo size={24} variant="transparent" />
      </div>

      <div className="mb-4 flex items-center gap-4">
        <button
          type="button"
          data-testid="replay-toggle"
          onClick={onToggle}
          aria-label={playing ? d.replay.pause : d.replay.play}
          className="flex size-[54px] shrink-0 items-center justify-center rounded-full bg-orange shadow-[0_10px_24px_-10px_rgba(232,98,31,0.9)] transition-transform duration-150 active:scale-95"
        >
          {playing ? (
            <IconPlayerPause size={20} className="fill-white text-white" stroke={0} />
          ) : (
            <IconPlayerPlay size={20} className="ml-0.5 fill-white text-white" stroke={0} />
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <div className="flex h-7 items-center gap-[3px]" aria-hidden>
            {BAR_HEIGHTS.map((height, bar) => (
              <span
                key={bar}
                className={cn(
                  'w-[3px] rounded-full transition-colors duration-200',
                  bar < playedBars ? 'bg-orange' : 'bg-white/22',
                  playing && bar === activeBar && 'animate-pulse',
                )}
                style={{ height }}
              />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between text-[0.6875rem] text-white/60">
            <span data-testid="replay-counter" className="tabular">
              {d.replay.stepCounter(Math.min(index + 1, stepCount), stepCount)} · {clock(elapsed)}
            </span>
            <span className="tabular">{clock(total)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <div
          className="inline-flex min-w-0 shrink rounded-chip bg-white/12 p-1 text-[0.75rem] font-medium"
          role="group"
          aria-label={d.profile.voiceLanguage}
        >
          {(
            [
              { id: 'hi', label: d.languages.hindi },
              { id: 'en', label: d.languages.english },
              { id: 'bn', label: d.languages.bengali },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onLang(option.id)}
              aria-pressed={lang === option.id}
              className={cn(
                'min-h-[44px] min-w-[44px] shrink-0 rounded-chip px-2.5 text-[0.6875rem] transition-colors duration-150',
                lang === option.id
                  ? 'bg-white font-semibold text-ink'
                  : 'text-white/65 hover:text-white',
                option.id === 'hi' && 'deva',
                option.id === 'bn' && 'beng',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onSpeed}
          aria-label={d.profile.voiceSpeed}
          className="flex h-11 items-center gap-1 rounded-chip bg-white/12 px-3.5 text-[0.75rem] font-medium text-white/80 transition-colors duration-150 hover:bg-white/20 active:scale-95"
        >
          <span className="tabular">{speed}x</span>
          <IconInfoCircle className="size-3.5 text-white/55" aria-hidden />
        </button>
      </div>
    </section>
  )
}
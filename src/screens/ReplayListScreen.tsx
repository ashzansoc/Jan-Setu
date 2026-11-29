import { useNavigate } from 'react-router-dom'
import { IconArrowLeft, IconFileText, IconPlayerPlay, IconShare, IconTrash } from '@tabler/icons-react'
import type { Complaint } from '@/lib/complaints/types'
import { displayTitle, shortLocation } from '@/lib/complaints/display'
import { useComplaints } from '@/state/complaints'
import { useDict, useUiLang } from '@/lib/i18n'
import { formatClock } from '@/lib/format'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/cn'

/**
 * The Replay tab, styled to the Stitch Action Replay shell: warm canvas,
 * sticky breadcrumb header, and one dark player card per replayable complaint.
 */
export function ReplayListScreen() {
  const d = useDict()
  const lang = useUiLang()
  const navigate = useNavigate()
  const complaints = useComplaints((s) => s.complaints)

  const replayable = complaints
    .filter((complaint) => complaint.timeline.length > 1)
    .slice()
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  const shareAll = async () => {
    const text = replayable
      .map((complaint) => `${displayTitle(complaint, lang)} — ${complaint.location.label}`)
      .join('\n')
    try {
      if (navigator.share) {
        await navigator.share({ title: d.replay.title, text })
        return
      }
      await navigator.clipboard.writeText(text)
    } catch {
      /* user dismissed the share sheet */
    }
  }

  return (
    <div className="app-bloom min-h-svh">
      <div className="mx-auto w-full max-w-[560px] pb-[calc(112px+env(safe-area-inset-bottom))]">
        <header className="safe-x sticky top-0 z-30 flex items-center justify-between gap-2 bg-canvas/90 pb-3 pt-[max(14px,env(safe-area-inset-top))] backdrop-blur-md">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label={d.actions.back}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-chip transition-transform duration-150 active:scale-95"
          >
            <IconArrowLeft size={20} stroke={2} />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="deva text-[0.6875rem] font-semibold leading-tight tracking-wide text-orange">
              {d.replay.eyebrow}
            </p>
            <h1 className="truncate text-[1.375rem] font-bold leading-tight text-ink">
              {d.replay.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void shareAll()}
            aria-label={d.replay.share}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-chip transition-transform duration-150 active:scale-95"
          >
            <IconShare size={19} stroke={2} />
          </button>
        </header>

        <main className="safe-x pt-2">
          <p className="mb-6 text-center text-[0.75rem] font-medium leading-relaxed text-muted">{d.replay.helper}</p>

          {replayable.length === 0 ? (
            <div className="rounded-card border border-dashed border-line-strong bg-surface/70 px-5 py-10 text-center">
              <p className={cn('text-[0.875rem] leading-relaxed text-muted', lang === 'hi' && 'deva')}>
                {d.complaints.empty}
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="mt-4 inline-flex h-12 items-center rounded-btn bg-ink px-5 text-[0.875rem] font-semibold text-white transition-transform duration-150 active:scale-95"
              >
                {d.home.tapToSpeak}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {replayable.map((complaint) => (
                <ReplayCard key={complaint.id} complaint={complaint} onOpen={() => navigate(`/replay/${complaint.id}`)} />
              ))}
            </div>
          )}

          <section className="mb-6 mt-8 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate('/complaints')}
              className="flex h-[52px] items-center justify-center gap-2 rounded-btn bg-ink px-4 text-[0.875rem] font-semibold text-white transition-transform duration-150 active:scale-95"
            >
              <IconFileText size={16} stroke={2} />
              {d.nav.complaints}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex h-[52px] items-center justify-center gap-2 rounded-btn border border-line-strong bg-surface px-4 text-[0.875rem] font-semibold text-ink transition-transform duration-150 active:scale-95"
            >
              {d.home.tapToSpeak}
            </button>
          </section>
        </main>
      </div>
    </div>
  )
}

function ReplayCard({ complaint, onOpen }: { complaint: Complaint; onOpen: () => void }) {
  const d = useDict()
  const lang = useUiLang()
  const last = complaint.timeline[complaint.timeline.length - 1]

  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-panel bg-ink p-5 text-left text-white shadow-[0_18px_40px_-20px_rgba(23,23,29,0.6)] transition-transform duration-150 active:scale-[0.99]"
    >
      <div className="mb-4.5 flex items-center gap-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-white/10">
          <IconTrash className="size-5 text-orange-bright" stroke="currentColor" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[1rem] font-bold tracking-tight text-white">{displayTitle(complaint, lang)}</h2>
          <p className="mt-0.5 truncate text-[0.75rem] text-white/65">
            {shortLocation(complaint.location.label)}
            {complaint.reference ? ` · ${complaint.reference}` : ''}
          </p>
        </div>
        <Logo size={24} variant="transparent" />
      </div>

      <div className="flex items-center gap-4">
        <span className="flex size-[54px] shrink-0 items-center justify-center rounded-full bg-orange shadow-[0_10px_24px_-10px_rgba(232,98,31,0.9)]">
          <IconPlayerPlay className="ml-0.5 size-5 fill-white text-white" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex h-7 items-center gap-[3px]" aria-hidden>
            {[8, 20, 28, 16, 24, 28, 12, 20, 24, 16, 20, 12, 8].map((height, bar) => (
              <span
                key={bar}
                className={cn('w-[3px] rounded-full', bar < 5 ? 'bg-orange' : 'bg-white/22')}
                style={{ height }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[0.6875rem] text-white/60">
            <span className="tabular">
              {d.replay.stepCounter(complaint.timeline.length, complaint.timeline.length)}
              {last ? ` · ${formatClock(last.at, lang)}` : ''}
            </span>
            <span className="tabular">{d.lifecycle[complaint.status]}</span>
          </div>
        </div>
      </div>
    </button>
  )
}
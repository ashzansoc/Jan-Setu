import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { IconArrowRight, IconPencil } from '@tabler/icons-react'
import { ScreenShell } from '@/components/layout/ScreenShell'
import { dispatchChannel, offerChannel } from '@/lib/flow'
import { Button } from '@/components/ui/Button'
import { useConversation } from '@/state/conversation'
import { useDict, useUiLang } from '@/lib/i18n'
import { CATEGORY_LABEL, type Category } from '@/lib/complaints/types'
import { formatDurationDays } from '@/lib/format'
import { cn } from '@/lib/cn'

const EDITABLE: Category[] = ['sanitation', 'streetlight', 'water', 'road', 'drainage']

export function UnderstandScreen() {
  const d = useDict()
  const lang = useUiLang()
  const navigate = useNavigate()
  const draft = useConversation((s) => s.draft)
  const extraction = useConversation((s) => s.extraction)
  const question = useConversation((s) => s.question)
  const updateDraft = useConversation((s) => s.updateDraft)
  const pendingChoice = useConversation((s) => s.pendingChoice)

  useEffect(() => {
    if (!draft) navigate('/', { replace: true })
  }, [draft, navigate])

  if (!draft) return null

  const rows: { label: string; value: string; accent?: boolean }[] = [
    { label: d.understand.fields.intent, value: d.understand.intentValue },
    { label: d.understand.fields.category, value: CATEGORY_LABEL[draft.category][lang], accent: true },
    {
      label: d.understand.fields.problem,
      value:
        lang === 'hi'
          ? extraction?.problemHi ?? draft.problem
          : extraction?.problemEn ?? draft.problem,
    },
    { label: d.understand.fields.location, value: draft.location.label, accent: true },
    {
      label: d.understand.fields.duration,
      value: draft.durationDays
        ? formatDurationDays(draft.durationDays, lang)
        : lang === 'hi'
          ? 'नहीं बताया गया'
          : 'Not stated',
    },
    {
      label: d.understand.fields.urgency,
      value: draft.urgency === 'high' ? d.understand.urgencyHigh : d.understand.urgencyNormal,
    },
    {
      label: d.understand.fields.department,
      value: `${draft.department.name} · ${draft.department.jurisdiction}`,
    },
    {
      label: d.understand.fields.language,
      value: extraction?.language === 'hi' ? 'हिन्दी' : extraction?.language === 'mixed' ? 'Hinglish' : extraction?.language === 'bn' ? 'বাংলা' : extraction?.language === 'ta' ? 'தமிழ்' : 'English',
    },
    { label: d.understand.fields.missing, value: question ? d.clarify[question] : d.understand.nothingMissing },
  ]

  return (
    <ScreenShell title={d.understand.title} subtitle={d.understand.subtitle} backTo="/">
      <div className="safe-x">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-card bg-surface px-4 py-4 shadow-card"
        >
          <p className="eyebrow">
            {d.understand.youSaid}
          </p>
          <p
            className={cn(
              'mt-2 text-[0.9375rem] italic leading-relaxed text-ink-soft',
              lang === 'hi' && 'deva not-italic',
            )}
          >
            “{draft.transcript}”
          </p>
        </motion.div>

        <ul className="mt-4.5 overflow-hidden rounded-card bg-surface shadow-card">
          {rows.map((row, index) => (
            <motion.li
              key={row.label}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 + index * 0.045, duration: 0.3 }}
              className="flex items-start gap-3 border-b border-line px-4 py-3.5 last:border-b-0"
            >
              <span className="w-[104px] shrink-0 pt-0.5 text-[0.6875rem] font-semibold uppercase leading-snug tracking-[0.06em] text-muted">
                {row.label}
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 text-[0.9375rem] leading-snug text-ink',
                  row.accent && 'font-semibold',
                  lang === 'hi' && 'deva',
                )}
              >
                {row.value}
              </span>
            </motion.li>
          ))}
        </ul>

        <div className="mt-4.5 rounded-card border border-line bg-surface/70 p-4">
          <p className="flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-muted">
            <IconPencil size={12.5} stroke={2.4} aria-hidden />
            {d.actions.edit}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {EDITABLE.map((category) => {
              const selected = draft.category === category
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => updateDraft({ category, problem: CATEGORY_LABEL[category].en })}
                  className={cn(
                    'h-10 rounded-chip border px-3.5 text-[0.8125rem] font-semibold transition-colors duration-150',
                    selected
                      ? 'border-orange/40 bg-orange-wash text-orange-deep'
                      : 'border-line-strong bg-surface text-ink-mute hover:bg-surface-sunk',
                  )}
                >
                  {CATEGORY_LABEL[category][lang]}
                </button>
              )
            })}
          </div>

          <label htmlFor="draft-location" className="sr-only">
            {d.understand.fields.location}
          </label>
          <input
            id="draft-location"
            value={draft.location.label}
            onChange={(event) => updateDraft({ location: { label: event.target.value } })}
            placeholder={d.understand.fields.location}
            className="mt-3.5 h-12 w-full rounded-btn border border-line bg-surface px-3.5 text-[0.875rem] text-ink focus:border-orange/50 focus:outline-none"
          />
        </div>
      </div>

      {pendingChoice && (
        <div className="safe-x mt-5 rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[0.8125rem] font-bold text-ink">{d.channel.selectTitle}</p>
          <div className="mt-3 flex flex-col gap-2">
            {(['portal', 'mail', 'both'] as const).map((choice) => (
              <Button
                key={choice}
                full
                size="lg"
                onClick={() => void dispatchChannel(choice)}
                iconRight={<IconArrowRight size={18} stroke={2.4} />}
              >
                {d.channel.options[choice].title}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-[0.6875rem] text-muted">{d.channel.question}</p>
        </div>
      )}

      <div
        className="safe-x mt-5"
        style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom))' }}
      >
        <div className="mb-2.5">
          <Button full size="lg" onClick={offerChannel} iconRight={<IconArrowRight size={18} stroke={2.4} />}>
            {d.channel.selectTitle}
          </Button>
        </div>

        <Button
          full
          size="lg"
          onClick={() => navigate('/preview')}
          disabled={!draft.location.label.trim()}
          iconRight={<IconArrowRight size={18} stroke={2.4} />}
        >
          {d.understand.looksRight}
        </Button>
      </div>
    </ScreenShell>
  )
}

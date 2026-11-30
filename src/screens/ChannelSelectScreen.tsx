import { useEffect, useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import {
  IconArrowRight,
  IconBuilding,
  IconCheck,
  IconMail,
  IconMicrophone,
  IconPlayerPlay,
  IconShieldCheck,
  IconStar,
  IconWorld,
} from '@tabler/icons-react'
import { ScreenShell } from '@/components/layout/ScreenShell'
import { useDict } from '@/lib/i18n'
import { useSettings } from '@/state/settings'
import { useConversation } from '@/state/conversation'
import { beginListening, dispatchChannel, type ChannelChoice } from '@/lib/flow'
import { speak } from '@/lib/voice/tts'
import { CATEGORY_LABEL } from '@/lib/complaints/types'
import { cn } from '@/lib/cn'
import { MailPreview } from '@/components/complaints/MailPreview'

/**
 * The channel step: portal, email, or both.
 *
 * The question is asked out loud by the flow; this screen is the visual answer
 * to it. Tapping a card dispatches the same `dispatchChannel` the spoken answer
 * uses, so voice and touch cannot diverge.
 */
export function ChannelSelectScreen() {
  const d = useDict()
  const navigate = useNavigate()
  const settings = useSettings()
  const lang = settings.uiLang === 'hi' ? 'hi' : 'en'
  const { extraction, transcript, research, pendingChoice } = useConversation()
  const [selected, setSelected] = useState<ChannelChoice>('both')
  const [preview, setPreview] = useState(false)

  // The flow moves on by itself when the choice is answered by voice.
  useEffect(() => {
    if (!pendingChoice) navigate('/understand', { replace: true })
  }, [pendingChoice, navigate])

  if (!extraction) return <Navigate to="/" replace />

  const issue = CATEGORY_LABEL[extraction.category][lang]
  const place = extraction.location ?? research?.authority ?? ''
  const speechLang = extraction.speechLang

  const askAgain = () => {
    void speak(d.tts.chooseChannel, { lang: speechLang, rate: settings.voiceSpeed })
  }

  const confirm = () => {
    void dispatchChannel(selected)
    navigate('/understand', { replace: true })
  }

  const options: { id: ChannelChoice; title: string; badge: string; body: string; icon: typeof IconWorld }[] = [
    { id: 'portal', title: d.channel.options.portal.title, badge: d.channel.options.portal.badge, body: d.channel.options.portal.body, icon: IconBuilding },
    { id: 'mail', title: d.channel.options.mail.title, badge: d.channel.options.mail.badge, body: d.channel.options.mail.body, icon: IconMail },
    { id: 'both', title: d.channel.options.both.title, badge: d.channel.options.both.badge, body: d.channel.options.both.body, icon: IconWorld },
  ]

  return (
    <ScreenShell title={d.channel.title} subtitle={d.channel.selectTitle} backTo="/understand">
      <div className="safe-x space-y-4 pb-2">
        {/* What the assistant understood, and the question being asked. */}
        <div className="relative overflow-hidden rounded-card bg-surface-lowest p-4 shadow-card">
          <span className="pointer-events-none absolute -right-4 -top-4 size-20 rounded-full bg-primary-fixed/25 blur-xl" />
          <div className="flex items-start gap-3">
            <span className="relative mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
              <IconMicrophone size={20} stroke={2.2} />
              <span className="absolute -bottom-0.5 -right-0.5 flex size-3">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-secondary opacity-75" />
                <span className="relative inline-flex size-3 rounded-full bg-secondary" />
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-semibold text-primary">{d.channel.aiName}</span>
                  <span className="rounded-full bg-secondary-container px-1.5 py-0.5 text-[11px] font-bold text-on-secondary-container">
                    {d.channel.listening}
                  </span>
                </div>
              </div>
              <p className="text-[17px] font-semibold leading-snug text-ink">
                {d.channel.understood(settings.name)}
              </p>
              <p className="mt-0.5 text-[14px] text-muted">{d.channel.question}</p>
            </div>
          </div>
        </div>

        {/* The captured issue, so the citizen can check what will be filed. */}
        <div className="space-y-3 rounded-card bg-surface p-3.5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{d.channel.captured}</span>
            {place && (
              <span className="rounded-full bg-surface-container-highest px-2 py-0.5 text-[11px] font-semibold text-ink">
                {place}
              </span>
            )}
          </div>
          <div className="flex items-start gap-3 rounded-lg bg-surface-lowest p-3 shadow-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-tertiary-fixed text-on-tertiary-fixed">
              <IconBuilding size={22} stroke={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">{issue}</p>
              {extraction.location && <p className="truncate text-[12px] text-muted">{extraction.location}</p>}
            </div>
          </div>
          {transcript && (
            <div className="flex items-center gap-2 rounded-lg bg-surface-lowest px-3 py-2">
              <button
                type="button"
                onClick={askAgain}
                aria-label={d.channel.listenAgain}
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary"
              >
                <IconPlayerPlay size={14} stroke={0} />
              </button>
              <p className="min-w-0 flex-1 truncate text-[12px] text-ink">“{transcript}”</p>
            </div>
          )}
        </div>

        {/* Channel choices. */}
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-[17px] font-semibold text-ink">{d.channel.selectTitle}</h2>
          <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[11px] font-semibold text-muted">
            {d.channel.required}
          </span>
        </div>

        <div role="radiogroup" aria-label={d.channel.selectTitle} className="space-y-3">
          {options.map((option) => {
            const active = selected === option.id
            const Icon = option.icon
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelected(option.id)}
                className={cn(
                  'w-full rounded-card p-4 text-left shadow-card transition-all active:scale-[0.99]',
                  active ? 'bg-surface-lowest ring-2 ring-primary' : 'bg-surface-lowest',
                )}
              >
                {option.id === 'both' && (
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-on-primary">
                      <IconStar size={13} stroke={0} />
                      {d.channel.options.both.badge}
                    </span>
                    <span className="text-[11px] font-semibold text-primary">{d.channel.options.both.flag}</span>
                  </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary">
                      <Icon size={18} stroke={2} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-ink">{option.title}</span>
                        {option.id !== 'both' && (
                          <span className="rounded-full bg-surface-container-highest px-2 py-0.5 text-[11px] font-semibold text-muted">
                            {option.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12px] leading-snug text-muted">{option.body}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'mt-1 flex size-6 shrink-0 items-center justify-center rounded-full',
                      active ? 'bg-primary text-on-primary' : 'bg-surface-container text-transparent',
                    )}
                  >
                    <IconCheck size={13} stroke={3.4} />
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Speak the answer instead of tapping. */}
        <div className="flex items-center justify-between gap-3 rounded-card bg-surface p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{d.channel.speakToSelect}</p>
            <p className="truncate text-[13px] font-semibold text-ink">“{d.channel.options[selected].title}”</p>
          </div>
          <button
            type="button"
            onClick={() => void beginListening()}
            className="flex shrink-0 items-center gap-1 rounded-lg bg-surface-container-highest px-2.5 py-1.5 text-[11px] font-bold text-ink"
          >
            <IconMicrophone size={15} stroke={2.2} />
            {d.channel.tapToSpeak}
          </button>
        </div>

        {/* What the citizen can hold the system to. */}
        <div className="flex items-center gap-3 rounded-card bg-secondary-container/40 p-3">
          <IconShieldCheck size={24} stroke={2.2} className="shrink-0 text-secondary" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-on-secondary-container">{d.channel.slaTitle}</p>
            <p className="text-[12px] leading-snug text-on-secondary-container">{d.channel.slaBody}</p>
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={confirm}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-btn bg-primary text-[15px] font-bold text-on-primary shadow-md active:scale-[0.99]"
          >
            {d.channel.confirm}
            <IconArrowRight size={20} stroke={2.2} />
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={askAgain}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-btn bg-surface text-[13px] font-semibold text-muted"
            >
              <IconPlayerPlay size={16} stroke={0} />
              {d.channel.listenAgain}
            </button>
            <button
              type="button"
              onClick={() => navigate('/understand')}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-btn bg-surface text-[13px] font-semibold text-muted"
            >
              {d.channel.editDetails}
            </button>
          </div>
        </div>
      </div>
      {preview && <MailPreview onClose={() => setPreview(false)} />}
    </ScreenShell>
  )
}
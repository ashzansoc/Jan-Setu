import { useState } from 'react'
import { IconMail, IconMicrophone, IconPencil, IconPhone, IconShieldCheck, IconShieldLock, IconIdBadge, IconVolume } from '@tabler/icons-react'
import { Avatar } from '@/components/Avatar'
import { GoogleMark } from '@/components/GoogleMark'
import { useAuth } from '@/lib/firebase/useAuth'
import { useSettings } from '@/state/settings'
import { useDictation } from '@/lib/voice/useDictation'
import { primary } from '@/lib/onboarding/copy'
import { cn } from '@/lib/cn'

interface FieldRowProps {
  icon: React.ReactNode
  label: string
  value: string
  note?: string
  editable: boolean
  onEdit: () => void
  editLabel: string
}

function FieldRow({ icon, label, value, note, editable, onEdit, editLabel }: FieldRowProps) {
  return (
    <div className="flex min-h-[68px] items-center justify-between gap-2 rounded-card bg-surface-lowest p-4 shadow-chip">
      <div className="min-w-0 flex-1 pr-2">
        <span className="flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
          <span className="text-tertiary">{icon}</span>
          {label}
        </span>
        <span className="mt-1.5 block truncate text-[0.9375rem] font-semibold text-on-surface">{value}</span>
        {note && <span className="mt-1 block text-[0.6875rem] leading-snug text-on-surface-variant">{note}</span>}
      </div>
      {editable ? (
        <button
          type="button"
          onClick={onEdit}
          aria-label={editLabel}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-low text-on-surface-variant transition-colors duration-150 active:bg-primary-fixed active:text-primary"
        >
          <IconPencil size={18} strokeWidth={2} aria-hidden />
        </button>
      ) : (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full text-secondary">
          <IconShieldCheck size={22} stroke={2} aria-hidden />
        </span>
      )}
    </div>
  )
}

/**
 * Step 4 — confirm the details the account provides.
 *
 * Name and phone are editable, because a government complaint must not be filed
 * with a details line the citizen never checked. Email comes from the connected
 * account and is never editable here.
 */
export function ProfileDetailsStep({
  lang,
  name,
  phone,
  email,
  onNameChange,
  onPhoneChange,
  onNext,
}: {
  lang: 'hi' | 'en'
  name: string
  phone: string
  email: string | null
  onNameChange: (value: string) => void
  onPhoneChange: (value: string) => void
  onNext: () => void
}) {
  const auth = useAuth()
  const [editing, setEditing] = useState<'name' | 'phone' | null>(null)
  const [draftName, setDraftName] = useState(name)
  const [draftPhone, setDraftPhone] = useState(phone)

  const connected = Boolean(auth.user)
  const t = (key: Parameters<typeof primary>[0]) => primary(key, lang)
  const speechLang = useSettings((s) => s.speechLang)
  const dictation = useDictation({
    lang: speechLang,
    silenceMs: 1800,
    onFinal: (text) => onNameChange(text),
  })

  // Name and phone are mandatory: a complaint cannot be filed without them.
  const nameValid = name.trim().length >= 2
  const digits = phone.replace(/\D/g, '')
  const phoneValid = digits.length === 10 || (digits.length === 12 && digits.startsWith('91'))
  const canContinue = nameValid && phoneValid
  const missing: string | null = !nameValid
    ? t('nameRequired')
    : !phoneValid
      ? digits.length === 0
        ? t('phoneRequired')
        : t('phoneInvalid')
      : null

  return (
    <div className="px-4 pb-8 pt-2">
      <div className="mb-6 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-chip bg-surface-container-high px-3 py-1.5">
          <span className="size-2 rounded-full bg-primary" />
          <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-on-surface-variant">
            {t('step4of5')}
          </span>
        </span>
        <ListenPill lang={lang} />
      </div>

      <div className="mb-6 flex items-center gap-3.5 rounded-card bg-surface-lowest p-4 shadow-chip">
        <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <IconVolume size={24} stroke={2} aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col">
          <h2 className={cn('truncate text-[1.0625rem] font-semibold leading-tight text-on-surface', lang === 'hi' && 'deva')}>
            {t('confirmInfo')}
          </h2>
          <p className="mt-1 flex items-center gap-1 text-[0.75rem] text-on-surface-variant">
            {connected ? (
              <>
                <GoogleMark size={13} />
                {t('fromGoogle')}
              </>
            ) : (
              t('detailsEditable')
            )}
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-col items-center text-center">
        <div className="relative">
          <div className="size-24 rounded-full bg-surface-container p-1 shadow-chip">
            {connected ? (
              <img
                src={auth.user?.photoURL ?? ''}
                alt=""
                className="size-full rounded-full object-cover"
              />
            ) : (
              <Avatar size={90} ring={false} />
            )}
          </div>
          {connected && (
            <span className="absolute -bottom-0.5 -right-0.5 flex size-8 items-center justify-center rounded-full bg-surface-lowest shadow-chip">
              <GoogleMark size={16} />
            </span>
          )}
        </div>
        {connected && (
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-chip bg-secondary-container/60 px-3 py-1 text-on-secondary-container">
            <span className="size-1.5 rounded-full bg-secondary" />
            <span className="text-[0.6875rem] font-bold">{t('connected')}</span>
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <FieldRow
          icon={<IconIdBadge size={14} strokeWidth={2} />}
          label={`${t('fullName')} · ${t('required')}`}
          value={name || '—'}
          editable
          editLabel={t('editName')}
          onEdit={() => {
            setDraftName(name)
            setEditing('name')
          }}
        />

        <FieldRow
          icon={<IconMail size={14} strokeWidth={2} />}
          label={t('email')}
          value={email ?? `— ${t('emailMissing')}`}
                  editable={false}
          editLabel=""
          onEdit={() => {}}
        />

        <FieldRow
          icon={<IconPhone size={14} strokeWidth={2} />}
          label={`${t('mobile')} · ${t('required')}`}
          value={phone || '—'}
          note={t('mobileNote')}
          editable
          editLabel={t('editMobile')}
          onEdit={() => {
            setDraftPhone(phone)
            setEditing('phone')
          }}
        />
      </div>

      <div className="mt-4.5 flex items-start gap-2.5 rounded-btn bg-surface-container p-3.5">
        <IconShieldLock size={17} strokeWidth={2} className="mt-px shrink-0 text-secondary" aria-hidden />
        <p className="text-[0.75rem] leading-relaxed text-on-surface-variant">
          {t('privacyNote')}
        </p>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B140F]/40 p-4">
          <div className="w-full max-w-[420px] rounded-panel bg-surface p-5 shadow-[0_18px_60px_-20px_rgba(23,23,29,0.45)]">
            <p className="mb-2.5 text-[0.6875rem] font-bold uppercase tracking-wider text-on-surface-variant">
              {editing === 'name' ? t('fullName') : t('mobile')}
            </p>
            <input
              autoFocus
              inputMode={editing === 'phone' ? 'numeric' : 'text'}
              value={editing === 'name' ? draftName : draftPhone}
              onChange={(event) =>
                editing === 'name'
                  ? setDraftName(event.target.value)
                  : setDraftPhone(event.target.value)
              }
              className="h-12 w-full rounded-btn border border-outline-variant bg-surface-lowest px-4 text-[0.9375rem] text-on-surface focus:border-primary focus:outline-none"
            />
            <div className="mt-4.5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-12 flex-1 rounded-btn bg-surface-container text-[0.875rem] font-semibold text-on-surface"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (editing === 'name') onNameChange(draftName)
                  else onPhoneChange(draftPhone)
                  setEditing(null)
                }}
                className="h-12 flex-1 rounded-btn bg-primary text-[0.875rem] font-bold text-on-primary"
              >
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2.5 pt-2">
        {missing && (
          <p
            data-testid="profile-missing"
            className="rounded-btn bg-peach px-3.5 py-3 text-[0.8125rem] font-medium leading-relaxed text-primary"
          >
            {missing}
          </p>
        )}
        <button
          type="button"
          data-testid="profile-next"
          onClick={onNext}
          disabled={!canContinue}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-btn bg-primary text-on-primary shadow-[0_14px_30px_-14px_rgba(170,48,0,0.65)] transition-transform duration-150 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-45"
        >
          <span className="text-[0.9375rem] font-bold">{t('next')}</span>
        </button>
        <button
          type="button"
          onClick={() => (dictation.listening ? dictation.stop() : dictation.start())}
          aria-pressed={dictation.listening}
          className={cn(
            'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-btn text-[0.8125rem] font-semibold transition-colors duration-150',
            dictation.listening ? 'bg-coral text-white' : 'bg-surface-lowest text-on-surface active:bg-surface-container',
          )}
        >
          <IconMicrophone size={18} strokeWidth={2} className={dictation.listening ? 'text-white' : 'text-primary'} aria-hidden />
          <span className={cn(dictation.listening && 'animate-pulse')}>
            {dictation.listening ? (lang === 'hi' ? 'सुन रहे हैं…' : 'Listening…') : t('editByVoice')}
          </span>
        </button>
      </div>
    </div>
  )
}

function ListenPill({ lang }: { lang: 'hi' | 'en' }) {
  return (
    <span className="flex items-center gap-1.5 rounded-chip bg-primary-fixed px-3.5 py-1.5">
      <IconVolume size={17} className="text-primary" stroke={2} aria-hidden />
      <span className="text-[0.8125rem] font-semibold text-primary">{primary('listen', lang)}</span>
    </span>
  )
}
import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconArrowLeft,
  IconCheck,
  IconChevronRight,
  IconHeart,
  IconHome,
  IconListCheck,
  IconLanguage,
  IconLock,
  IconMicrophone,
  IconPencil,
  IconPhoneCall,
  IconTrash,
  IconUsers,
  IconVolume,
  IconContrast,
} from '@tabler/icons-react'
import { Avatar } from '@/components/Avatar'
import { Logo } from '@/components/Logo'
import { LanguageSheet } from '@/components/Header'
import { Button } from '@/components/ui/Button'
import { useComplaints } from '@/state/complaints'
import { useSettings, type LanguageChoice } from '@/state/settings'
import { useDict } from '@/lib/i18n'
import { localRepository } from '@/lib/complaints/repository'
import { cn } from '@/lib/cn'
import { useAuth } from '@/lib/firebase/useAuth'
import { uploadAvatar } from '@/lib/firebase/sync'

const SPEAKING: { key: 'slow' | 'normal' | 'fast'; value: number }[] = [
  { key: 'slow', value: 0.85 },
  { key: 'normal', value: 1 },
  { key: 'fast', value: 1.15 },
]

const I_SPEAK: { key: 'hindi' | 'hinglish' | 'english' | 'bengali' | 'tamil' | 'marathi'; value: LanguageChoice }[] = [
  { key: 'hindi', value: 'hi' },
  { key: 'hinglish', value: 'hinglish' },
  { key: 'english', value: 'en' },
  { key: 'bengali', value: 'bn' },
  { key: 'tamil', value: 'ta' },
  { key: 'marathi', value: 'mr' },
]

/** 44×44 minimum with the visual pill drawn inside it. */
function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 active:scale-95"
    >
      <span
        className={cn(
          'flex h-[26px] w-[46px] items-center rounded-full p-[3px] transition-colors duration-200',
          on ? 'bg-orange' : 'bg-line-strong',
        )}
      >
        <span
          className={cn(
            'size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-out-soft)]',
            on && 'translate-x-5',
          )}
        />
      </span>
    </button>
  )
}

/** One settings row: square icon tile, label + hint, then the control. */
function Row({
  icon,
  tone = 'bg-canvas-deep text-ink-mute',
  title,
  sub,
  onClick,
  href,
  control,
  danger,
}: {
  icon: ReactNode
  tone?: string
  title: string
  sub?: string
  onClick?: () => void
  href?: string
  control?: ReactNode
  danger?: boolean
}) {
  const body = (
    <>
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-[11px]', tone)}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-[0.875rem] font-semibold leading-snug', danger ? 'text-danger' : 'text-ink')}>
          {title}
        </span>
        {sub && <span className="mt-0.5 block text-[0.75rem] leading-snug text-muted">{sub}</span>}
      </span>
      {control ?? <IconChevronRight size={16} className="shrink-0 text-faint" stroke={2.4} />}
    </>
  )

  const cls =
    'flex min-h-[56px] w-full items-center gap-3 px-1 text-left transition-colors duration-150'

  if (href) {
    return (
      <a href={href} className={cn(cls, 'rounded-btn hover:bg-surface-sunk')}>
        {body}
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} className={cn(cls, 'rounded-btn hover:bg-surface-sunk')}>
      {body}
    </button>
  )
}

/** A titled block of rows on one card. */
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="eyebrow mb-2.5 px-1">{label}</h2>
      <div className="divide-y divide-line rounded-card bg-surface p-2 shadow-card">{children}</div>
    </section>
  )
}

export function ProfileScreen() {
  const d = useDict()
  const navigate = useNavigate()
  const settings = useSettings()
  const clearAll = useComplaints((s) => s.clearAll)
  const auth = useAuth()
  const [langOpen, setLangOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const uploadPhoto = (file: File) => {
    if (!file.type.startsWith('image/')) return
    if (file.size > 2_500_000) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result
      if (typeof dataUrl !== 'string') return
      // Show immediately from the data URL, then push to Storage if signed in.
      settings.setAvatarPhoto(dataUrl)
      if (auth.user) {
        uploadAvatar(auth.user.uid, dataUrl)
          .then((url) => settings.setAvatarPhoto(url))
          .catch(() => {})
      }
    }
    reader.readAsDataURL(file)
  }

  const exportData = () => {
    const blob = new Blob([localRepository.exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `jansetu-data-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  // The slider runs 1–100; the app stores a 1–1.3 text scale.
  const sliderValue = Math.round(((settings.textScale - 1) / 0.3) * 100)
  const sizeLabel =
    sliderValue > 66 ? d.profile.sizeLarge : sliderValue > 33 ? d.profile.sizeMedium : d.profile.sizeSmall

  const voiceLabel = settings.speechLang.startsWith('hi')
    ? 'हिंदी'
    : settings.speechLang.startsWith('bn')
      ? 'বাংলা'
      : settings.speechLang.startsWith('ta')
        ? 'தமிழ்'
        : 'English'

  return (
    <div className="app-bloom min-h-svh pb-[calc(112px+env(safe-area-inset-bottom))]">
      <div className="safe-x mx-auto max-w-[560px] pt-[max(14px,env(safe-area-inset-top))]">
        {/* ---- Header ---- */}
        <header className="mb-5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="eyebrow">{d.profile.eyebrow}</p>
            <h1 className="mt-1 text-[1.75rem] font-extrabold leading-[1.15] text-ink">
              {d.nav.profile}
            </h1>
          </div>
          <button
            type="button"
            aria-label={d.profile.voiceSearch}
            onClick={() => navigate('/')}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-orange shadow-chip transition-transform duration-150 active:scale-95"
          >
            <IconMicrophone className="size-5" stroke={2} />
          </button>
        </header>

        {/* ---- Identity card ---- */}
        <section className="mb-6 rounded-panel bg-surface p-5 shadow-card">
          <div className="flex items-start gap-3.5">
            <div className="relative shrink-0">
              <Avatar size={60} ring={false} />
              <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-success text-white ring-2 ring-surface">
                <IconCheck className="size-3" stroke={3.4} />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[1.125rem] font-bold leading-snug text-ink">
                {settings.name ?? 'Kamla Devi'}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] font-medium text-muted">
                <span>+91 98••••421</span>
                <span className="text-muted">·</span>
                <span className="font-semibold text-success">{d.profile.otpVerified}</span>
              </p>
              <p className="mt-1 flex items-center gap-1 text-[0.75rem] text-muted">
                <IconHome className="size-3.5 shrink-0" />
                <span className="truncate">Greater Kailash 2, New Delhi</span>
              </p>
            </div>
            <button
              type="button"
              aria-label={d.profile.editProfile}
              onClick={() => fileRef.current?.click()}
              className="-mr-1.5 -mt-1.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-ink/[0.05] hover:text-ink"
            >
              <IconPencil className="size-4" stroke={2.4} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) uploadPhoto(file)
                event.target.value = ''
              }}
            />
          </div>

          <dl className="mt-5 grid grid-cols-3 divide-x divide-line rounded-btn bg-surface-sunk py-3.5 text-center">
            {[
              { value: '8', label: d.profile.stats.filed, tone: 'text-ink' },
              { value: '5', label: d.profile.stats.resolved, tone: 'text-success' },
              { value: '2:40', label: d.profile.stats.avgMin, tone: 'text-indigo' },
            ].map((stat) => (
              <div key={stat.label}>
                <dd className={cn('text-[1.25rem] font-bold leading-none tabular', stat.tone)}>
                  {stat.value}
                </dd>
                <dt className="mt-1.5 text-[0.6875rem] font-medium leading-snug text-muted">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </section>

        {/* ---- Account (Firebase auth) ---- */}
        <section className="mb-6 rounded-card bg-surface p-4 shadow-card">
          {auth.user ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow">Account</p>
                <p className="mt-1 truncate text-[0.875rem] font-semibold text-ink">
                  {auth.user.email ?? (auth.user.isAnonymous ? 'Guest (synced)' : 'Signed in')}
                </p>
                <p className="text-[0.75rem] leading-snug text-muted">
                  Complaints &amp; places synced to the cloud
                </p>
              </div>
              <button
                type="button"
                onClick={() => void auth.signOut()}
                className="h-10 shrink-0 rounded-btn border border-line-strong px-3.5 text-[0.8125rem] font-semibold text-ink active:scale-95"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="eyebrow">Account</p>
                <p className="mt-1 text-[0.8125rem] leading-snug text-muted">
                  Sign in to back up your complaints &amp; places.
                </p>
              </div>
              <div className="grid gap-2.5">
                <Button
                  variant="ink"
                  size="md"
                  full
                  disabled={auth.loading}
                  onClick={() => void auth.signInGoogle()}
                >
                  Continue with Google
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  full
                  disabled={auth.loading}
                  onClick={() => void auth.signInGuest()}
                >
                  Guest
                </Button>
              </div>
              {auth.error && <p className="text-[0.75rem] text-danger">{auth.error}</p>}
            </div>
          )}
        </section>

        {/* ---- Language ---- */}
        <Group label={d.profile.sectionLanguage}>
          <div className="p-1">
            <h3 className="mb-2.5 text-[0.8125rem] font-bold text-ink">{d.profile.iSpeak}</h3>
            <div className="flex flex-wrap gap-2">
              {I_SPEAK.map((option) => {
                const selected = settings.languageChoice === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => settings.setLanguage(option.value)}
                    className={cn(
                      'inline-flex h-11 items-center gap-1 rounded-chip px-4 text-[0.8125rem] font-semibold transition-colors duration-150',
                      selected
                        ? 'bg-orange text-white'
                        : 'border border-line-strong bg-surface text-ink-mute hover:bg-surface-sunk',
                    )}
                  >
                    {selected && <IconCheck className="size-3.5" stroke={3} />}
                    {d.languages[option.key]}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-1 border-t border-line pt-1">
            <Row
              icon={<IconLanguage className="size-4" stroke={2} />}
              tone="bg-indigo-wash text-indigo"
              title={d.profile.repliesIn}
              sub={d.profile.repliesInSub}
              control={
                <span className="flex h-9 shrink-0 items-center gap-1 rounded-chip bg-canvas-deep px-3.5 text-[0.75rem] font-bold text-ink">
                  {voiceLabel}
                  <IconChevronRight className="size-3.5 rotate-90 text-muted" stroke={2.5} />
                </span>
              }
              onClick={() => setLangOpen(true)}
            />
            <Row
              icon={<IconUsers className="size-4" stroke={2} />}
              tone="bg-canvas-deep text-ink-mute"
              title={d.profile.mixedLanguages}
              sub={d.profile.mixedLanguagesSub}
              control={
                <Toggle
                  on={settings.mixedLanguages}
                  onChange={settings.setMixedLanguages}
                  label={d.profile.mixedLanguages}
                />
              }
            />
          </div>
        </Group>

        {/* ---- Accessibility ---- */}
        <Group label={d.profile.sectionAccessibility}>
          <div className="p-1">
            <Row
              icon={<IconVolume className="size-4" stroke={2} />}
              tone="bg-peach text-orange-deep"
              title={d.profile.readAloud}
              sub={d.profile.readAloudSub}
              control={<Toggle on={settings.readAloud} onChange={settings.setReadAloud} label={d.profile.readAloud} />}
            />
          </div>

          <div className="border-t border-line px-1 py-3">
            <p className="mb-2.5 text-[0.8125rem] font-semibold text-ink">{d.profile.speakingSpeed}</p>
            <div
              className="flex rounded-btn bg-canvas-deep p-1"
              role="group"
              aria-label={d.profile.speakingSpeed}
            >
              {SPEAKING.map((option) => {
                const selected = Math.abs(settings.voiceSpeed - option.value) < 0.01
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => settings.setVoiceSpeed(option.value)}
                    className={cn(
                      'h-11 flex-1 rounded-[10px] text-[0.75rem] transition-colors duration-150',
                      selected
                        ? 'bg-surface font-bold text-ink shadow-chip'
                        : 'font-medium text-muted hover:text-ink',
                    )}
                  >
                    {d.profile[option.key]}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="border-t border-line px-1 py-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-[0.8125rem] font-semibold text-ink">{d.profile.textSize}</p>
              <span className="text-[0.75rem] font-medium text-muted">{sizeLabel}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[0.75rem] font-semibold text-faint" aria-hidden>A</span>
              <input
                type="range"
                min={1}
                max={100}
                value={sliderValue}
                aria-label={d.profile.textSizeAdjust}
                onChange={(event) => settings.setTextScale(1 + (Number(event.target.value) / 100) * 0.3)}
                style={{ '--slider-fill': `${sliderValue}%` } as React.CSSProperties}
                className="slider-track h-11 w-full cursor-pointer appearance-none bg-transparent focus:outline-none"
              />
              <span className="text-[1rem] font-black text-ink" aria-hidden>A</span>
            </div>
          </div>

          <div className="border-t border-line p-1">
            <Row
              icon={<IconContrast className="size-4" stroke={2} />}
              title={d.profile.highContrast}
              control={
                <Toggle on={settings.highContrast} onChange={settings.setHighContrast} label={d.profile.highContrast} />
              }
            />
            <Row
              icon={<IconPhoneCall className="size-4" stroke={2} />}
              tone="bg-success-wash text-success"
              title={d.profile.vibrate}
              control={<Toggle on={settings.vibrate} onChange={settings.setVibrate} label={d.profile.vibrate} />}
            />
          </div>
        </Group>

        {/* ---- Places & family ---- */}
        <Group label={d.profile.sectionPlaces}>
          <div className="p-1">
            <Row
              icon={<IconHome className="size-4" fill="currentColor" />}
              tone="bg-peach text-orange-deep"
              title={d.profile.places.home}
              sub={d.profile.places.homeSub}
              onClick={() => navigate('/places')}
            />
            <Row
              icon={<IconHeart className="size-4" fill="currentColor" />}
              tone="bg-indigo-wash text-indigo"
              title={d.profile.places.daughter}
              sub={d.profile.places.daughterSub}
              onClick={() => navigate('/places')}
            />
            <Row
              icon={<IconUsers className="size-4" fill="currentColor" />}
              tone="bg-success-wash text-success"
              title={d.profile.places.helper}
              sub={d.profile.places.helperSub}
              onClick={() => navigate('/places')}
            />
          </div>
        </Group>

        {/* ---- Action Centre ---- */}
        <Group label={d.action.title}>
          <div className="p-1">
            <Row
              icon={<IconListCheck className="size-4" stroke={2} />}
              tone="bg-peach text-orange-deep"
              title={d.action.title}
              sub={d.action.subtitle}
              onClick={() => navigate('/actions')}
            />
          </div>
        </Group>

        {/* ---- Privacy & consent ---- */}
        <Group label={d.profile.sectionPrivacy}>
          <div className="p-1">
            <Row
              icon={<IconLock className="size-4" fill="currentColor" />}
              tone="bg-indigo-wash text-indigo"
              title={d.profile.privacy.alwaysAsk}
              sub={d.profile.privacy.alwaysAskSub}
              control={
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas-deep text-muted">
                  <IconLock className="size-3.5" fill="currentColor" />
                </span>
              }
            />
            <Row
              icon={<IconMicrophone className="size-4" stroke={2} />}
              tone="bg-peach text-orange-deep"
              title={d.profile.privacy.recordings}
              sub={d.profile.privacy.recordingsSub}
              href="#recordings"
            />
            <Row
              icon={<IconCheck className="size-4" stroke={2} />}
              title={d.profile.privacy.history}
              sub={d.profile.privacy.historySub}
              href="#history"
            />
            <Row
              icon={<IconTrash className="size-4" stroke={2} />}
              tone="bg-danger-wash text-danger"
              title={d.profile.privacy.delete}
              sub={d.profile.privacy.deleteSub}
              danger
              onClick={() => setConfirmDelete(true)}
            />
          </div>
        </Group>

        {/* ---- Help banner ---- */}
        <div className="mb-5 flex items-center gap-3 rounded-card bg-ink p-4 text-white shadow-card">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-white/10">
            <Logo size={28} variant="transparent" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.875rem] font-bold leading-tight">{d.profile.helpTitle}</p>
            <p className="mt-0.5 text-[0.75rem] leading-snug text-white/65">{d.profile.helpSub}</p>
          </div>
          <button
            type="button"
            aria-label={d.profile.activateVoiceHelp}
            onClick={() => navigate('/')}
            className="-mr-1.5 flex size-11 shrink-0 items-center justify-center rounded-full text-orange-bright transition-colors duration-150 hover:bg-white/10"
          >
            <IconMicrophone className="size-5" fill="currentColor" />
          </button>
        </div>

        {/* ---- Data & reset ---- */}
        <div className="mb-8 space-y-2.5">
          <Button full variant="secondary" size="md" onClick={exportData} icon={<IconArrowLeft className="size-4 rotate-180" stroke={2} />}>
            {d.profile.exportData}
          </Button>
          <Button
            full
            variant="ghost"
            size="md"
            onClick={() => {
              settings.resetOnboarding()
              navigate('/welcome', { replace: true })
            }}
            icon={<IconArrowLeft className="size-4" stroke={2} />}
          >
            {d.profile.signOut}
          </Button>
          <p className="pt-1 text-center text-[0.6875rem] leading-relaxed text-muted">
            {d.profile.footer}
          </p>
        </div>
      </div>

      <LanguageSheet open={langOpen} onClose={() => setLangOpen(false)} />

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
          <button
            type="button"
            aria-label={d.actions.cancel}
            className="absolute inset-0 bg-[#1B140F]/40"
            onClick={() => setConfirmDelete(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-sm rounded-panel bg-canvas p-5 shadow-[0_18px_60px_-20px_rgba(23,23,29,0.45)]"
          >
            <p className="text-[0.9375rem] leading-relaxed text-ink">{d.profile.deleteConfirm}</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="secondary" size="md" onClick={() => setConfirmDelete(false)}>
                {d.actions.cancel}
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={() => {
                  clearAll()
                  setConfirmDelete(false)
                  navigate('/')
                }}
              >
                {d.profile.deleteAll}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
import { useState } from 'react'
import { IconLanguage, IconShieldCheck, IconShieldLock } from '@tabler/icons-react'
import { Logo } from '@/components/Logo'
import { GoogleMark } from '@/components/GoogleMark'
import { useAuth } from '@/lib/firebase/useAuth'
import { useSettings } from '@/state/settings'
import { primary } from '@/lib/onboarding/copy'
import { cn } from '@/lib/cn'

/**
 * Step 1 — Simple Google Login.
 *
 * Real Google sign-in through the existing Firebase auth hook. When no account
 * is configured the citizen can continue without one: the app works offline and
 * this screen says so rather than blocking.
 */
export function GoogleLoginStep({
  lang,
  onNext,
}: {
  lang: 'hi' | 'en'
  onNext: () => void
}) {
  const auth = useAuth()
  const t = (key: Parameters<typeof primary>[0]) => primary(key, lang)
  const setLanguage = useSettings((s) => s.setLanguage)
  const [busy, setBusy] = useState(false)
  // `signInGoogle` reports failures through the hook, not by throwing, so this
  // must render `auth.error`. A local error state here shadowed it and made
  // every sign-in failure look like the button simply doing nothing.
  const error = auth.error

  const signIn = async () => {
    setBusy(true)
    try {
      // Advances only on a real sign-in: cancel and failure keep the citizen on
      // this step with the reason shown, instead of walking them forward signed
      // out.
      if (await auth.signInGoogle()) onNext()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="px-4 pb-6">
      <div className="mb-5 mt-2 flex flex-col items-center text-center">
        <span className="mb-5 inline-flex items-center gap-1.5 rounded-chip bg-surface-container px-3.5 py-1.5">
          <span className="size-2 rounded-full bg-secondary" />
          <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-on-surface-variant">
            {t('brand')}
          </span>
        </span>

        <div className="relative mb-5 flex items-center justify-center">
          <div className="relative z-10 flex size-16 items-center justify-center rounded-panel bg-surface-lowest shadow-card">
            <Logo size={44} variant="transparent" />
          </div>
          <span className="absolute -bottom-1 -right-1 z-20 flex size-7 items-center justify-center rounded-full bg-secondary text-white ring-2 ring-surface">
            <IconShieldCheck size={15} stroke={2.4} aria-hidden />
          </span>
        </div>

        <h1 className="mb-2 text-[1.5rem] font-extrabold leading-tight tracking-tight text-on-surface">
          {t('namaste')}
        </h1>
        <p className="text-[0.9375rem] font-medium leading-snug text-on-surface-variant">{t('speakOpen')}</p>
        <p className="mt-1 text-[0.875rem] leading-snug text-on-surface-variant">{t('voiceAction')}</p>
      </div>

      <div className="flex w-full flex-col items-center rounded-panel bg-surface-lowest p-5 shadow-card">
        <button
          type="button"
          onClick={() => void signIn()}
          disabled={busy}
          data-testid="google-signin"
          className="flex min-h-[60px] w-full items-center justify-center gap-3.5 rounded-btn bg-surface-low px-5 py-3.5 transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
        >
          <GoogleMark />
          <span className="flex flex-col text-left">
            <span className="text-[15px] font-bold leading-tight text-on-surface">
              {t('google')}
            </span>
            <span className="text-[12px] leading-tight text-on-surface-variant">
              {t('googleSub')}
            </span>
          </span>
        </button>

        <p className="mt-3.5 flex items-center gap-1.5 text-[0.8125rem] font-semibold text-secondary">
          <IconShieldLock size={16} stroke={2} aria-hidden />
          {t('noPassword')}
        </p>

        <div className="mt-4 flex w-full items-center justify-between gap-2 rounded-btn bg-surface-container p-3">
          <span className="flex min-w-0 items-center gap-2.5">
            <IconLanguage size={18} className="shrink-0 text-primary" stroke={2} aria-hidden />
            <span className="truncate text-[0.8125rem] font-semibold text-on-surface">{t('preferredLanguage')}</span>
          </span>
          <span className="flex shrink-0 items-center rounded-[10px] bg-surface-lowest p-0.5 shadow-chip">
            {(['hi', 'en'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setLanguage(option)}
                aria-pressed={lang === option}
                className={cn(
                  'h-11 min-w-[46px] rounded-[10px] px-3 text-[0.6875rem] font-bold transition-colors duration-150',
                  lang === option
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface',
                  option === 'hi' && 'deva',
                )}
              >
                {option === 'hi' ? 'हिन्दी' : 'EN'}
              </button>
            ))}
          </span>
        </div>
      </div>

      {error && (
        <p className="mt-3.5 rounded-btn bg-danger-wash px-3.5 py-3 text-[0.8125rem] leading-relaxed text-danger">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onNext}
        data-testid="skip-signin"
        className="mt-2.5 min-h-[44px] w-full text-center text-[0.8125rem] font-semibold text-on-surface-variant transition-colors duration-150 hover:text-primary"
      >
        {t('signedOut')}
      </button>

      <div className="mt-4 flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-chip bg-secondary-container px-3.5 py-1.5 text-on-secondary-container">
          <IconShieldCheck size={15} stroke={2} aria-hidden />
          <span className="text-[0.6875rem] font-bold tracking-tight">{t('govIntegrated')}</span>
        </span>
        <p className="mt-2.5 max-w-xs text-[0.75rem] leading-relaxed text-on-surface-variant">
          {t('encrypted')}
        </p>
      </div>
    </div>
  )
}
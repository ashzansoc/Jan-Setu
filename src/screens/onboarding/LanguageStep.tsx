import { useState } from 'react'
import { IconCircleCheck, IconKeyboard, IconVolume } from '@tabler/icons-react'
import { useSettings, type LanguageChoice } from '@/state/settings'
import { primary } from '@/lib/onboarding/copy'
import { SpeakingChip } from './OnboardingChrome'
import { cn } from '@/lib/cn'

interface LanguageOption {
  id: LanguageChoice
  glyph: string
  label: string
  script?: string
}

const OPTIONS: LanguageOption[] = [
  { id: 'hi', glyph: 'हि', label: 'हिन्दी', script: 'deva' },
  { id: 'en', glyph: 'EN', label: 'English' },
  { id: 'hinglish', glyph: 'H+E', label: 'Hinglish' },
  { id: 'bn', glyph: 'বাं', label: 'বাংলা', script: 'beng' },
  { id: 'mr', glyph: 'म', label: 'मराठी', script: 'deva' },
  { id: 'ta', glyph: 'த', label: 'தமிழ்', script: 'tamil' },
]

/** Step 2 — अपनी भाषा चुनें. */
export function LanguageStep({ lang, onNext }: { lang: 'hi' | 'en'; onNext: () => void }) {
  const choice = useSettings((s) => s.languageChoice)
  const setLanguage = useSettings((s) => s.setLanguage)
  const [picked, setPicked] = useState<LanguageChoice>(choice)
  const t = (key: Parameters<typeof primary>[0]) => primary(key, lang)

  return (
    <div className="px-4 pb-10">
      <div className="flex flex-col items-center pb-6 pt-4 text-center">
        <div className="relative my-5 flex items-center justify-center">
          <span className="absolute size-28 rounded-full bg-primary/12" aria-hidden />
          <span className="absolute size-24 rounded-full bg-primary-fixed-dim/35" aria-hidden />
          <button
            type="button"
            aria-label="Replay spoken prompt"
            className="relative z-10 flex size-20 items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_16px_36px_-14px_rgba(170,48,0,0.6)] transition-transform duration-150 active:scale-95"
          >
            <IconVolume size={32} stroke={2} aria-hidden />
          </button>
        </div>

        <SpeakingChip lang={lang} />
        <h1 className={cn('mt-2.5 text-[1.375rem] font-bold leading-tight text-on-surface', lang === 'hi' && 'deva')}>
          {t('chooseLanguage')}
        </h1>
        <p className="mt-1.5 text-[0.875rem] leading-snug text-on-surface-variant">{t('languageHint')}</p>
      </div>

      <div role="radiogroup" aria-label="Language selection" className="grid grid-cols-2 gap-3">
        {OPTIONS.map((option) => {
          const selected = picked === option.id
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPicked(option.id)}
              className={cn(
                'relative flex min-h-[68px] items-center justify-between gap-2 rounded-card bg-surface-lowest p-4 transition-[transform,border-color] duration-150 active:scale-[0.98]',
                selected ? 'border-2 border-primary' : 'border-2 border-line',
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full text-[0.75rem] font-bold',
                    selected ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface',
                    option.script,
                  )}
                >
                  {option.glyph}
                </span>
                <span className={cn('truncate text-[0.9375rem] font-bold text-on-surface', option.script)}>
                  {option.label}
                </span>
              </span>
              <IconCircleCheck
                size={20}
                strokeWidth={2}
                className={selected ? 'shrink-0 text-primary' : 'shrink-0 text-transparent'}
                aria-hidden
              />
            </button>
          )
        })}
      </div>

      <div className="flex flex-col items-center gap-1.5 pt-8">
        <button
          type="button"
          data-testid="language-next"
          onClick={() => {
            setLanguage(picked)
            onNext()
          }}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-btn bg-primary text-on-primary shadow-[0_14px_30px_-14px_rgba(170,48,0,0.65)] transition-transform duration-150 active:scale-[0.98]"
        >
          <span className="text-[0.9375rem] font-bold">{t('next')}</span>
        </button>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 px-4 text-[0.8125rem] font-semibold text-on-surface-variant transition-colors duration-150 hover:text-primary"
        >
          <IconKeyboard size={17} strokeWidth={2} aria-hidden />
          {t('typeInstead')}
        </button>
      </div>
    </div>
  )
}

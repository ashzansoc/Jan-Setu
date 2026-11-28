import type { ReactNode } from 'react'
import { IconArrowLeft, IconArrowRight, IconUser, IconVolume } from '@tabler/icons-react'
import { primary } from '@/lib/onboarding/copy'
import { cn } from '@/lib/cn'

/** Onboarding surfaces sit on the reference's warm stone background. */
export const OB_SURFACE = 'bg-surface'

/**
 * Fixed header from the reference: back affordance, centred step counter,
 * and a neutral identity chip. The counter is a pill on some steps and a bare
 * label on others, so the pill is opt-in.
 */
export function ObHeader({
  step,
  total,
  onBack,
  lang = 'en',
  variant = 'default',
}: {
  step: number
  total: number
  onBack?: () => void
  lang?: 'hi' | 'en'
  variant?: 'default' | 'pill'
}) {
  const stepLabel = lang === 'hi' ? `चरण ${step} / ${total}` : `Step ${step} of ${total}`

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-surface/90 pt-[max(10px,env(safe-area-inset-top))] shadow-[0_1px_10px_rgba(23,23,29,0.05)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[560px] items-center justify-between px-4">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="flex size-11 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-150 hover:bg-surface-container-high hover:text-on-surface"
          >
            <IconArrowLeft size={22} strokeWidth={2} aria-hidden />
          </button>
        ) : (
          <span className="size-11" aria-hidden />
        )}

        {variant === 'pill' ? (
          <span className="inline-flex items-center gap-1.5 rounded-chip bg-surface-container-high px-3.5 py-1.5 text-on-surface-variant">
            <span className="size-2 rounded-full bg-primary" />
            <span className="text-[0.75rem] font-bold tracking-wide">{stepLabel}</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-on-surface-variant">
            <span className="size-2 rounded-full bg-primary" />
            {stepLabel}
          </span>
        )}

        <span className="flex size-9 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant">
          <IconUser size={18} strokeWidth={2} aria-hidden />
        </span>
      </div>

      {variant === 'default' && (
        <div className="mx-auto w-full max-w-[560px] px-4 pb-2.5">
          <div className="mx-auto flex max-w-xs items-center gap-1.5">
            {Array.from({ length: total }).map((_, index) => (
              <span
                key={index}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors duration-300',
                  index < step ? 'bg-primary' : 'bg-surface-container-highest',
                )}
              />
            ))}
          </div>
        </div>
      )}
    </header>
  )
}

/** "सुनें • Listen" pill that reads the current step aloud. */
export function ListenButton({ onClick, lang = 'hi' }: { onClick: () => void; lang?: 'hi' | 'en' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[44px] items-center gap-1.5 rounded-chip bg-primary-fixed px-3.5 py-1.5 text-on-primary-fixed transition-transform duration-150 active:scale-95"
    >
      <IconVolume size={18} className="text-primary" stroke={2} aria-hidden />
      <span className="text-[0.8125rem] font-semibold text-primary">{primary('listen', lang)}</span>
    </button>
  )
}

/** Primary full-width call to action from the reference. */
export function ObPrimaryButton({
  children,
  onClick,
  disabled,
  testId,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  testId?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={cn(
        'flex min-h-[56px] w-full items-center justify-center gap-2 rounded-btn bg-primary text-on-primary shadow-[0_14px_30px_-14px_rgba(170,48,0,0.65)] transition-transform duration-150 active:scale-[0.98] disabled:opacity-50',
      )}
    >
      <span className="text-[0.9375rem] font-bold">{children}</span>
      <IconArrowRight size={22} strokeWidth={2} aria-hidden />
    </button>
  )
}

/** Rounded pill variant used by the final step. */
export function ObPillButton({
  children,
  onClick,
  trailingIcon,
  testId,
}: {
  children: ReactNode
  onClick: () => void
  trailingIcon?: ReactNode
  testId?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-chip bg-primary text-on-primary shadow-[0_14px_30px_-14px_rgba(170,48,0,0.6)] transition-transform duration-150 active:scale-[0.99]"
    >
      <span className="text-[1rem] font-bold">{children}</span>
      {trailingIcon}
    </button>
  )
}

/** "जनसेतु बोल रहा है" chip with the three bouncing bars. */
export function SpeakingChip({ lang = 'hi' }: { lang?: 'hi' | 'en' }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-chip bg-secondary-container/50 px-3 py-1 text-on-secondary-container">
      <span className="flex items-end gap-0.5" aria-hidden>
        <span className="h-2.5 w-1 animate-bounce rounded-full bg-secondary" />
        <span className="h-3.5 w-1 animate-bounce rounded-full bg-secondary [animation-delay:150ms]" />
        <span className="h-2 w-1 animate-bounce rounded-full bg-secondary [animation-delay:300ms]" />
      </span>
      <span className="text-[0.6875rem] font-bold tracking-tight">{primary('speaking', lang)}</span>
    </span>
  )
}

/** "सुन रहे हैं... • Listening" chip. */
export function ListeningChip({ lang = 'hi' }: { lang?: 'hi' | 'en' }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-chip bg-secondary-container/50 px-3 py-1 text-on-secondary-container">
      <span className="flex items-end gap-0.5" aria-hidden>
        <span className="h-2.5 w-1 animate-bounce rounded-full bg-secondary" />
        <span className="h-4 w-1 animate-bounce rounded-full bg-secondary [animation-delay:150ms]" />
        <span className="h-3 w-1 animate-bounce rounded-full bg-secondary [animation-delay:300ms]" />
      </span>
      <span className="text-[0.8125rem] font-medium">{primary('listening', lang)}</span>
    </span>
  )
}
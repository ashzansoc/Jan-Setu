import { useEffect, useRef } from 'react'
import { IconArrowRight, IconCircleCheck, IconBulb, IconMapPin, IconWaveform, IconShieldCheck, IconShieldLock, IconIdBadge, IconMicrophone, IconVolume } from '@tabler/icons-react'
import { usePlaces } from '@/state/places'
import { useSettings } from '@/state/settings'
import { OB, primary } from '@/lib/onboarding/copy'
import { cn } from '@/lib/cn'

/**
 * Step 5 — everything verified, ready to speak.
 *
 * The recap only lists what the profile actually holds: a ward is shown when a
 * home place exists, and the name when the citizen gave one. Nothing here is
 * implied.
 */
export function ReadyStep({
  lang,
  onFinish,
  onSample,
}: {
  lang: 'hi' | 'en'
  onFinish: () => void
  onSample: () => void
}) {
  const name = useSettings((s) => s.name)
  const places = usePlaces()
  const home = places.places.find((place) => place.isDefault) ?? places.places[0]
  const anchorRef = useRef<HTMLDivElement>(null)

  // The celebration from the reference, drawn only when motion is allowed.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const anchor = anchorRef.current
    if (!anchor) return
    const colors = ['#aa3000', '#006c53', '#8d4b00', '#95f1d0', '#ffb59f']
    for (let index = 0; index < 18; index += 1) {
      const dot = document.createElement('span')
      const size = 4 + Math.floor(Math.random() * 6)
      dot.className = 'absolute rounded-full pointer-events-none'
      dot.style.width = `${size}px`
      dot.style.height = `${size}px`
      dot.style.left = `${Math.floor(Math.random() * 100)}%`
      dot.style.top = '-10px'
      dot.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)]
      dot.style.opacity = '0.9'
      dot.style.transition = `all ${1.2 + Math.random() * 1.2}s cubic-bezier(0.25, 1, 0.5, 1)`
      anchor.appendChild(dot)
      window.setTimeout(() => {
        dot.style.transform = `translateY(${15 + Math.floor(Math.random() * 30)}px) scale(0.6)`
        dot.style.opacity = '0'
      }, 100 + index * 40)
    }
  }, [])

  const t = (key: Parameters<typeof primary>[0]) => primary(key, lang)
  const heading = OB.ready(name)[lang]

  return (
    <div className="px-4 pb-10">
      <div ref={anchorRef} className="relative h-4 w-full overflow-hidden pointer-events-none" />

      <div className="my-3 flex items-center justify-center">
        <span className="inline-flex items-center gap-2 rounded-chip bg-secondary-container px-3.5 py-1.5 text-on-secondary-container">
          <span className="size-1.5 rounded-full bg-secondary" />
          <span className="text-[0.6875rem] font-bold tracking-wide">
            {lang === 'hi' ? 'चरण 5 / 5 • अंतिम चरण' : 'Step 5 of 5 • Final Step'}
          </span>
        </span>
      </div>

      <div className="relative mt-4 flex flex-col items-center overflow-hidden rounded-panel bg-surface-lowest p-6 text-center shadow-card">
        <span className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full bg-primary-fixed/25" aria-hidden />
        <span className="pointer-events-none absolute -bottom-10 -left-10 size-28 rounded-full bg-secondary-fixed/30" aria-hidden />

        <div className="relative mb-5 flex size-20 items-center justify-center rounded-full bg-secondary-container">
          <span className="absolute inset-0 scale-125 rounded-full bg-secondary/15" aria-hidden />
          <IconShieldCheck size={40} className="relative text-secondary" stroke={2} aria-hidden />
        </div>

        <h1 className={cn('mb-1.5 text-[1.625rem] font-extrabold leading-tight tracking-tight text-on-surface', lang === 'hi' && 'deva')}>
          {heading}
        </h1>
        <p className="mb-5 text-[0.9375rem] font-medium leading-snug text-on-surface-variant">
          {t('readySub')}
        </p>

        <div className="mt-1 w-full max-w-xs rounded-btn bg-surface-low px-3.5 py-3 text-on-surface">
          <p className={cn('text-[0.875rem] leading-snug', lang === 'hi' && 'deva')}>{t('speakToFile')}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-on-surface-variant">
            {t('verifiedDetails')}
          </span>
          <span className="flex items-center gap-1 text-[0.6875rem] font-semibold text-secondary">
            <IconCircleCheck size={13} strokeWidth={2.4} aria-hidden />
            {t('active')}
          </span>
        </div>

        {home && (
          <div className="flex min-h-[60px] items-center justify-between gap-2 rounded-card bg-surface-lowest p-3.5 shadow-chip">
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-container text-primary">
                <IconMapPin size={19} strokeWidth={2} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col text-left">
                <span className={cn('truncate text-[0.875rem] font-semibold text-on-surface', lang === 'hi' && 'deva')}>
                  {home.locality}
                </span>
                <span className="truncate text-[0.75rem] text-on-surface-variant">
                  {[home.zone, home.pincode].filter(Boolean).join(' • ') || t('active')}
                </span>
              </span>
            </span>
            <IconCircleCheck size={19} strokeWidth={2} className="shrink-0 text-secondary" aria-hidden />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex min-h-[56px] items-center gap-2.5 rounded-card bg-surface-lowest p-3 shadow-chip">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-secondary">
              <IconWaveform size={17} strokeWidth={2} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[0.8125rem] font-semibold text-on-surface deva">हिन्दी</span>
              <span className="truncate text-[0.6875rem] text-on-surface-variant">
                {lang === 'hi' ? 'हिन्दी आवाज़' : 'Hindi Voice'}
              </span>
            </span>
          </div>
          {name && (
            <div className="flex min-h-[56px] items-center gap-2.5 rounded-card bg-surface-lowest p-3 shadow-chip">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-tertiary">
                <IconIdBadge size={17} strokeWidth={2} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className={cn('truncate text-[0.8125rem] font-semibold text-on-surface', lang === 'hi' && 'deva')}>
                  {name}
                </span>
                <span className="truncate text-[0.6875rem] text-on-surface-variant">{t('verified')}</span>
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 w-full rounded-card bg-surface-container p-4">
        <span className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-wide text-on-surface-variant">
          <IconBulb size={16} strokeWidth={2} className="text-primary" aria-hidden />
          {t('sampleCommand')}
        </span>
        <button
          type="button"
          onClick={onSample}
          className="mt-2.5 flex min-h-[56px] w-full items-center justify-between gap-2 rounded-btn bg-surface-lowest px-4 py-3 text-left shadow-chip transition-transform duration-150 active:scale-[0.98]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
              <IconMicrophone size={18} strokeWidth={2} aria-hidden />
            </span>
            <span className={cn('truncate text-[0.8125rem] font-semibold text-on-surface', lang === 'hi' && 'deva')}>
              {t('sampleGarbage')}
            </span>
          </span>
          <IconVolume size={19} className="shrink-0 text-primary" aria-hidden />
        </button>
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          data-testid="onboarding-finish"
          onClick={onFinish}
          className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-chip bg-primary text-on-primary shadow-[0_14px_30px_-14px_rgba(170,48,0,0.6)] transition-transform duration-150 active:scale-[0.99]"
        >
          <span className="text-[1rem] font-bold">{t('start')}</span>
          <IconArrowRight size={22} strokeWidth={2} aria-hidden />
        </button>
        <span className="flex items-center justify-center gap-1.5 text-[0.75rem] text-on-surface-variant">
          <IconShieldLock size={16} strokeWidth={2} className="text-secondary" aria-hidden />
          {t('dataSafe')}
        </span>
      </div>
    </div>
  )
}
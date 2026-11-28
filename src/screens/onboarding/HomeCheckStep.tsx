import { useEffect, useState } from 'react'
import { IconCheck, IconHome, IconMapPin, IconMicrophone, IconRefresh, IconWorld } from '@tabler/icons-react'
import { usePlaces, type Place } from '@/state/places'
import { primary } from '@/lib/onboarding/copy'
import { ListeningChip } from './OnboardingChrome'
import { requestLocation } from '@/lib/permissions'
import { reverseGeocode } from '@/lib/geo'
import { cn } from '@/lib/cn'

type Choice = 'home' | 'elsewhere'
type DetectState = 'idle' | 'locating' | 'found' | 'denied' | 'unavailable'

/**
 * Step 3 — क्या आप अभी अपने घर पर हैं?
 *
 * The location is really detected: GPS → reverse geocode → a locality the
 * citizen confirms. When detection fails (permission denied, no fix, offline)
 * the card says so and offers the saved places or manual entry — it never shows
 * a sample address as if it were the citizen's own.
 */
export function HomeCheckStep({
  lang,
  onNext,
  onElsewhere,
}: {
  lang: 'hi' | 'en'
  onNext: () => void
  onElsewhere: () => void
}) {
  const places = usePlaces()
  const [choice, setChoice] = useState<Choice>('home')
  const [detect, setDetect] = useState<DetectState>('idle')
  const [detected, setDetected] = useState<string | null>(null)
  const [address, setAddress] = useState<{ city?: string | null; postcode?: string | null }>({})
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null)
  const t = (key: Parameters<typeof primary>[0]) => primary(key, lang)

  const locate = async () => {
    setDetect('locating')
    const result = await requestLocation()
    if (result.state !== 'granted') {
      setDetect(result.state === 'denied' ? 'denied' : 'unavailable')
      return
    }
    setCoords(result.coords)
    // Show the fix immediately — the street address is a progressive
    // enhancement and must never hold the citizen on this screen.
    setDetected(`${result.coords.latitude.toFixed(3)}, ${result.coords.longitude.toFixed(3)}`)
    setDetect('found')
    const resolved = await reverseGeocode(result.coords)
    if (resolved?.locality || resolved?.label) {
      setDetected(resolved.locality ?? resolved.label)
      setAddress({ city: resolved.city, postcode: resolved.postcode })
    }
  }

  // Detect once when the step opens.
  useEffect(() => {
    void locate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saved = places.places.find((place) => place.isDefault) ?? places.places[0]
  const wardLabel = detected ?? saved?.ward ?? saved?.locality ?? null

  /** Persist the confirmed area so the action engine files in the right ward. */
  const confirm = () => {
    if (!wardLabel) return
    const existing = places.places.find((place) => place.isDefault)
    if (existing) {
      places.updatePlace(existing.id, {
        locality: wardLabel,
        geoVerified: detect === 'found',
        ...(address.city ? { zone: address.city } : {}),
        ...(address.postcode ? { pincode: address.postcode } : {}),
        ...(coords ? { line1: `${wardLabel}, ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}` } : {}),
      })
    } else {
      const place: Omit<Place, 'id'> = {
        nickname: wardLabel,
        alias: wardLabel,
        line1: wardLabel,
        locality: wardLabel,
        pincode: '',
        zone: '',
        ward: '',
        geoVerified: detect === 'found',
        isDefault: true,
        tone: 'orange',
        shortcut: true,
      }
      places.addPlace(place)
    }
    onNext()
  }

  const statusLine = (() => {
    if (detect === 'locating') return lang === 'hi' ? 'आपकी जगह पता कर रहे हैं…' : 'Finding your area…'
    if (detect === 'found') return `${wardLabel} — ${t('wardDetected')}`
    if (detect === 'denied') return lang === 'hi' ? 'लोकेशन की अनुमति बंद है' : 'Location permission is off'
    if (detect === 'unavailable') return lang === 'hi' ? 'आपकी जगह पता नहीं चल सकी' : 'Could not detect your area'
    return t('chooseWard')
  })()

  return (
    <div className="px-4 pb-10">
      <div className="mb-6 mt-4 flex flex-col items-center text-center">
        <h1 className={cn('text-[1.375rem] font-bold leading-tight text-on-surface', lang === 'hi' && 'deva')}>
          {t('atHome')}
        </h1>
      </div>

      <div className="flex flex-col items-center justify-center py-4">
        <div className="relative flex size-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-primary/10" aria-hidden />
          <span className="absolute inset-2 rounded-full bg-primary-fixed-dim/30" aria-hidden />
          <button
            type="button"
            aria-label="Toggle voice listening"
            className="relative z-10 flex size-16 items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_14px_30px_-12px_rgba(170,48,0,0.6)] transition-transform duration-150 active:scale-95"
          >
            <IconMicrophone size={28} stroke={2} aria-hidden />
          </button>
        </div>
        <div className="mt-3">
          <ListeningChip lang={lang} />
        </div>
      </div>

      <div role="radiogroup" aria-label="Location options" className="mt-2 flex flex-col gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={choice === 'home'}
          onClick={() => setChoice('home')}
          className={cn(
            'flex min-h-[76px] w-full items-center justify-between gap-3 rounded-card bg-surface-lowest p-4 text-left transition-[transform,border-color] duration-150 active:scale-[0.99]',
            choice === 'home' ? 'border-2 border-primary' : 'border-2 border-line',
          )}
        >
          <span className="flex min-w-0 items-center gap-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconHome size={23} stroke={2} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={cn('text-[0.9375rem] font-semibold text-on-surface', lang === 'hi' && 'deva')}>
                {t('yesAtHome')}
              </span>
              <span className="mt-1 flex items-center gap-1 text-[0.75rem] font-bold text-primary">
                <IconMapPin size={13} strokeWidth={2.4} aria-hidden />
                <span className="truncate">{statusLine}</span>
              </span>
              {saved && !detected && detect !== 'locating' && (
                <span className="mt-1 text-[0.6875rem] leading-snug text-on-surface-variant">
                  {lang === 'hi' ? 'सहेजा हुआ पता' : 'Saved address'}: {saved.locality}
                </span>
              )}
            </span>
          </span>
          <span
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-full',
              choice === 'home'
                ? 'bg-primary text-on-primary'
                : 'border-2 border-line-strong text-transparent',
            )}
          >
            {choice === 'home' ? (
              <IconCheck size={17} strokeWidth={3} />
            ) : (
              <span className="size-3 rounded-full border-2 border-current" />
            )}
          </span>
        </button>

        {(detect === 'denied' || detect === 'unavailable') && (
          <button
            type="button"
            onClick={() => void locate()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-btn bg-surface-container text-[0.8125rem] font-semibold text-on-surface-variant"
          >
            <IconRefresh size={15} strokeWidth={2} aria-hidden />
            {lang === 'hi' ? 'फिर पता लगाएँ' : 'Try detecting again'}
          </button>
        )}

        <button
          type="button"
          role="radio"
          aria-checked={choice === 'elsewhere'}
          onClick={() => {
            setChoice('elsewhere')
            onElsewhere()
          }}
          className={cn(
            'flex min-h-[68px] w-full items-center justify-between gap-3 rounded-card bg-surface-lowest p-4 text-left transition-[transform,border-color] duration-150 active:scale-[0.99]',
            choice === 'elsewhere' ? 'border-2 border-primary' : 'border-2 border-line',
          )}
        >
          <span className="flex min-w-0 items-center gap-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant">
              <IconWorld size={23} stroke={2} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={cn('text-[0.9375rem] font-semibold text-on-surface', lang === 'hi' && 'deva')}>
                {t('elsewhere')}
              </span>
            </span>
          </span>
          <span
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-full',
              choice === 'elsewhere'
                ? 'bg-primary text-on-primary'
                : 'border-2 border-line-strong text-transparent',
            )}
          >
            {choice === 'elsewhere' ? (
              <IconCheck size={17} strokeWidth={3} />
            ) : (
              <span className="size-3 rounded-full border-2 border-current" />
            )}
          </span>
        </button>
      </div>

      <div className="pt-8">
        <button
          type="button"
          data-testid="home-check-next"
          onClick={confirm}
          disabled={!wardLabel || detect === 'locating'}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-btn bg-primary text-on-primary shadow-[0_14px_30px_-14px_rgba(170,48,0,0.65)] transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
        >
          <span className="text-[0.9375rem] font-bold">{t('next')}</span>
        </button>
      </div>
    </div>
  )
}
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconArrowLeft, IconCircleCheck, IconBuilding, IconCheck, IconHeart, IconHome, IconBulb, IconMapPinPlus, IconMessageCircle, IconMicrophone, IconSettings, IconUserCheck, IconUserPlus, IconUsers, IconVolume } from '@tabler/icons-react'
import { usePlaces, type Place } from '@/state/places'
import { useDict } from '@/lib/i18n'
import { speak, cancelSpeech } from '@/lib/voice/tts'
import { cn } from '@/lib/cn'

const TONE = {
  orange: { chip: 'bg-peach text-orange-deep', mic: 'bg-peach text-orange-deep' },
  purple: { chip: 'bg-indigo-wash text-indigo', mic: 'bg-indigo-wash text-indigo' },
  gray: { chip: 'bg-canvas-deep text-ink-mute', mic: 'bg-canvas-deep text-ink-mute' },
} as const

type Draft = Omit<Place, 'id'>

const EMPTY_DRAFT: Draft = {
  nickname: '',
  alias: '',
  line1: '',
  locality: '',
  pincode: '',
  zone: 'MCD South Zone',
  ward: 'Ward 88',
  geoVerified: false,
  isDefault: false,
  tone: 'gray',
  shortcut: true,
}

export function PlacesScreen() {
  const navigate = useNavigate()
  const d = useDict()
  const { places, helpers, addPlace, updatePlace, removePlace, makeDefault, removeHelper } = usePlaces()
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [listening, setListening] = useState(false)

  const openEdit = (place: Place) => {
    setEditing(place.id)
    setDraft({ ...place })
  }

  const openAdd = () => {
    setEditing('new')
    setDraft(EMPTY_DRAFT)
  }

  const save = () => {
    if (!draft.nickname.trim() || !draft.line1.trim()) return
    if (editing === 'new') addPlace(draft)
    else if (editing) updatePlace(editing, draft)
    setEditing(null)
    setDraft(EMPTY_DRAFT)
  }

  const listen = async () => {
    if (listening) {
      cancelSpeech()
      setListening(false)
      return
    }
    setListening(true)
    try {
      await speak(d.places.guidance, { lang: 'hi-IN', rate: 1 })
    } finally {
      setListening(false)
    }
  }

  return (
    <div className="app-bloom min-h-svh">
      <div className="mx-auto flex min-h-svh w-full max-w-[560px] flex-col pb-[calc(32px+env(safe-area-inset-bottom))]">
        <header className="safe-x sticky top-0 z-30 flex items-center justify-between gap-2 bg-canvas/90 pb-3 pt-[max(14px,env(safe-area-inset-top))] backdrop-blur-md">
          <button
            type="button"
            aria-label={d.places.goBack}
            onClick={() => navigate('/profile')}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-chip transition-transform duration-150 active:scale-95"
          >
            <IconArrowLeft size={20} stroke={2} />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="eyebrow text-orange">{d.places.eyebrow}</p>
            <h1 className="truncate text-[1.375rem] font-bold leading-tight text-ink">{d.places.title}</h1>
          </div>
          <span className="size-11 shrink-0" aria-hidden />
        </header>

        <main className="safe-x flex-1 pt-1">
          <div className="flex w-full flex-col pb-8">
            {/* Voice guidance card */}
            <div className="relative mb-5 overflow-hidden rounded-card bg-surface p-4 shadow-card">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-peach text-orange-deep">
                  <IconUsers size={20} stroke={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="eyebrow text-orange-deep">{d.places.voiceHelp}</span>
                    <button
                      type="button"
                      onClick={() => void listen()}
                      className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-chip bg-orange-wash px-3.5 text-[0.6875rem] font-semibold text-orange-deep transition-transform duration-150 active:scale-95"
                    >
                      <IconVolume size={13} stroke={2} />
                      <span>{listening ? d.places.listening : d.places.listen}</span>
                    </button>
                  </div>
                  <p className="text-[0.8125rem] leading-relaxed text-ink-soft">{d.places.guidance}</p>
                  <p className="mt-1 text-[0.6875rem] leading-snug text-muted">{d.places.guidanceSub}</p>
                </div>
              </div>
            </div>

            {/* Saved addresses */}
            <div className="mb-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-[1.0625rem] font-bold leading-tight text-ink">{d.places.savedTitle}</h2>
                  <span className="text-[0.75rem] font-medium text-muted">{d.places.savedSub}</span>
                </div>
                <span className="shrink-0 rounded-chip bg-orange-wash px-2.5 py-1 text-[0.6875rem] font-semibold text-orange-deep">
                  {d.places.activeCount(places.length)}
                </span>
              </div>

              <div className="mb-3.5 flex items-start gap-2.5 rounded-btn bg-warn-wash px-3.5 py-3">
                <IconBulb size={17} className="mt-px shrink-0 text-warn" stroke={2} />
                <p className="text-[0.75rem] font-medium leading-relaxed text-warn">
                  {d.places.tip} <span className="font-bold">"{d.places.tipHome}"</span>{' '}
                  {d.places.tipOr} <span className="font-bold">"{d.places.tipDaughter}"</span>
                </p>
              </div>

              {places.map((place) => (
                <div key={place.id} className="mb-3 rounded-card bg-surface p-4 shadow-card">
                  <div className="mb-2.5 flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-[12px]',
                          TONE[place.tone].chip,
                        )}
                      >
                        {place.tone === 'purple' ? (
                          <IconHeart size={20} fill="currentColor" />
                        ) : (
                          <IconHome size={20} stroke={2} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-[0.875rem] font-bold text-ink">{place.nickname}</h3>
                          {place.isDefault && (
                            <span className="shrink-0 rounded-chip bg-success-wash px-2 py-0.5 text-[0.6875rem] font-bold text-success">
                              {d.places.defaultBadge}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[0.6875rem] font-medium text-muted">
                          {d.places.aliasLabel}: "{place.alias || place.nickname}"
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={d.places.playAlias}
                      onClick={() => void speak(place.alias || place.nickname, { lang: 'hi-IN', rate: 1 })}
                      className={cn(
                        'flex size-11 shrink-0 items-center justify-center rounded-full transition-transform duration-150 active:scale-90',
                        TONE[place.tone].mic,
                      )}
                    >
                      <IconMicrophone size={15} stroke={2} />
                    </button>
                  </div>

                  <p className="mb-2.5 text-[0.8125rem] font-semibold leading-relaxed text-ink-soft">{place.line1}</p>

                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-chip bg-canvas-deep px-2.5 py-1 text-[0.6875rem] font-medium text-ink-mute">
                      <IconBuilding size={12} className="text-orange-deep" stroke={2} />
                      {[place.zone, place.ward].filter(Boolean).join(' • ') || place.locality}
                    </span>
                    {place.geoVerified && (
                      <span className="inline-flex items-center gap-1 rounded-chip bg-success-wash px-2.5 py-1 text-[0.6875rem] font-semibold text-success">
                        <IconCircleCheck size={12} stroke={2.4} />
                        {d.places.geoVerified}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {!place.isDefault && (
                      <button
                        type="button"
                        onClick={() => makeDefault(place.id)}
                        className="h-11 rounded-chip bg-success-wash px-4 text-[0.75rem] font-semibold text-success transition-transform duration-150 active:scale-95"
                      >
                        {d.places.makeDefault}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removePlace(place.id)}
                      className="h-11 rounded-chip bg-danger-wash px-4 text-[0.75rem] font-semibold text-danger transition-transform duration-150 active:scale-95"
                    >
                      {d.places.remove}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(place)}
                      className="h-11 rounded-chip bg-canvas-deep px-4 text-[0.75rem] font-semibold text-ink transition-transform duration-150 active:scale-95"
                    >
                      {d.places.edit}
                    </button>
                  </div>
                </div>
              ))}

              {/* Inline edit / add card */}
              {editing && (
                <div className="mb-3 rounded-card bg-surface p-4 shadow-card">
                  <div className="mb-3.5 flex items-center justify-between border-b border-line pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="size-2 rounded-full bg-orange" />
                      <h3 className="eyebrow text-ink">{d.places.editTitle}</h3>
                    </div>
                    <span className="rounded-chip bg-orange-wash px-2.5 py-1 text-[0.6875rem] font-semibold text-orange-deep">
                      {d.places.editBadge}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1.5 block text-[0.75rem] font-bold text-ink-soft" htmlFor="place-nick">
                        {d.places.nicknameLabel}
                      </label>
                      <input
                        id="place-nick"
                        type="text"
                        value={draft.nickname}
                        onChange={(event) => setDraft({ ...draft, nickname: event.target.value })}
                        className="h-12 w-full rounded-btn border border-line bg-surface-sunk px-3.5 text-[0.875rem] font-semibold text-ink outline-none focus:border-orange/50"
                      />
                      <p className="mt-1.5 text-[0.6875rem] leading-snug text-muted">{d.places.nicknameHint}</p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[0.75rem] font-bold text-ink-soft" htmlFor="place-line">
                        {d.places.lineLabel}
                      </label>
                      <input
                        id="place-line"
                        type="text"
                        value={draft.line1}
                        onChange={(event) => setDraft({ ...draft, line1: event.target.value })}
                        className="h-12 w-full rounded-btn border border-line bg-surface-sunk px-3.5 text-[0.875rem] font-semibold text-ink outline-none focus:border-orange/50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1.5 block text-[0.75rem] font-bold text-ink-soft" htmlFor="place-loc">
                          {d.places.localityLabel}
                        </label>
                        <input
                          id="place-loc"
                          type="text"
                          value={draft.locality}
                          onChange={(event) => setDraft({ ...draft, locality: event.target.value })}
                          className="h-12 w-full rounded-btn border border-line bg-surface-sunk px-3.5 text-[0.875rem] font-semibold text-ink outline-none focus:border-orange/50"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[0.75rem] font-bold text-ink-soft" htmlFor="place-pin">
                          {d.places.pincodeLabel}
                        </label>
                        <input
                          id="place-pin"
                          type="text"
                          value={draft.pincode}
                          onChange={(event) => setDraft({ ...draft, pincode: event.target.value })}
                          className="h-12 w-full rounded-btn border border-line bg-surface-sunk px-3.5 text-[0.875rem] font-semibold text-ink outline-none focus:border-orange/50"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-btn bg-success-wash p-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <IconCircleCheck size={16} className="shrink-0 text-success" stroke={2} />
                        <div className="min-w-0">
                          <p className="text-[0.6875rem] font-bold leading-tight text-success">
                            {d.places.wardAuto}
                          </p>
                          <p className="truncate text-[0.6875rem] text-success/85">
                            {[draft.zone, draft.ward].filter(Boolean).join(' • ') || draft.locality}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-[6px] bg-surface px-2 py-1 text-[0.6875rem] font-bold text-success">
                        {d.places.autoLinked}
                      </span>
                    </div>

                    <div className="flex min-h-[52px] items-center justify-between gap-3 py-1">
                      <div className="min-w-0">
                        <p className="text-[0.8125rem] font-bold text-ink">{d.places.shortcutTitle}</p>
                        <p className="text-[0.6875rem] leading-snug text-muted">{d.places.shortcutSub}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.shortcut}
                        aria-label={d.places.toggleShortcut}
                        onClick={() => setDraft({ ...draft, shortcut: !draft.shortcut })}
                        className="flex size-11 shrink-0 items-center justify-center rounded-full active:scale-95"
                      >
                        <span
                          className={cn(
                            'flex h-[26px] w-[46px] items-center rounded-full p-[3px] transition-colors duration-200',
                            draft.shortcut ? 'bg-orange' : 'bg-line-strong',
                          )}
                        >
                          <span
                            className={cn(
                              'size-5 rounded-full bg-white shadow-sm transition-transform duration-200',
                              draft.shortcut && 'translate-x-5',
                            )}
                          />
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={save}
                        className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-btn bg-orange text-[0.8125rem] font-bold text-white transition-transform duration-150 active:scale-95"
                      >
                        <IconCheck size={14} stroke={3} />
                        <span>{d.places.save}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(null)
                          setDraft(EMPTY_DRAFT)
                        }}
                        className="h-12 rounded-btn bg-canvas-deep px-5 text-[0.8125rem] font-semibold text-ink transition-transform duration-150 active:scale-95"
                      >
                        {d.places.cancel}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={openAdd}
                className="flex min-h-[64px] w-full flex-col items-center justify-center gap-1 rounded-card bg-surface px-4 py-3.5 text-orange-deep shadow-card transition-transform duration-150 active:scale-[0.98]"
              >
                <span className="flex items-center gap-2 text-[0.8125rem] font-bold">
                  <IconMapPinPlus size={16} stroke={2} />{d.places.addNew}
                </span>
                <span className="text-[0.6875rem] font-medium text-muted">
                  {d.places.addNewSub}
                </span>
              </button>
            </div>

            {/* Trusted helper */}
            <div className="mb-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-[1.0625rem] font-bold leading-tight text-ink">{d.places.helperTitle}</h2>
                  <span className="text-[0.75rem] font-medium text-muted">{d.places.helperSub}</span>
                </div>
                <span className="shrink-0 rounded-chip bg-success-wash px-2.5 py-1 text-[0.6875rem] font-semibold text-success">
                  {d.places.helperBadge}
                </span>
              </div>

              {helpers.map((helper) => (
                <div key={helper.id} className="mb-3 rounded-card bg-surface p-4 shadow-card">
                  <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-line pb-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success-wash text-success">
                        <IconUsers size={22} stroke={2} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-[0.875rem] font-bold text-ink">{helper.name}</h3>
                          <span className="shrink-0 rounded-chip bg-success-wash px-2 py-0.5 text-[0.6875rem] font-semibold text-success">
                            {helper.relation}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[0.6875rem] text-muted">
                          <span>{helper.phone}</span>
                          <IconCircleCheck size={12} className="text-success" />
                          <span className="text-[0.6875rem] font-medium text-success">{d.places.otpVerified}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={d.places.helperSettings}
                      onClick={() => removeHelper(helper.id)}
                      className="-mr-1.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-ink/[0.05] hover:text-ink"
                    >
                      <IconSettings size={16} stroke={2} />
                    </button>
                  </div>

                  <div className="mb-3.5 space-y-3 rounded-btn bg-surface-sunk p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <IconMessageCircle size={14} className="shrink-0 text-success" stroke={2} />
                        <div className="min-w-0">
                          <p className="text-[0.75rem] font-medium text-ink-soft">{d.places.helperWhatsapp}</p>
                          <p className="text-[0.6875rem] leading-snug text-muted">{d.places.helperWhatsappSub}</p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'size-2.5 shrink-0 rounded-full',
                          helper.whatsapp ? 'bg-success' : 'bg-line-strong',
                        )}
                        aria-hidden
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <IconUserCheck size={14} className="shrink-0 text-orange-deep" stroke={2} />
                        <div className="min-w-0">
                          <p className="text-[0.75rem] font-medium text-ink-soft">{d.places.helperApprove}</p>
                          <p className="text-[0.6875rem] leading-snug text-muted">Can approve resolution if you're away</p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'size-2.5 shrink-0 rounded-full',
                          helper.canApprove ? 'bg-success' : 'bg-line-strong',
                        )}
                        aria-hidden
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => removeHelper(helper.id)}
                      className="h-11 rounded-chip px-4 text-[0.75rem] font-semibold text-danger active:opacity-75"
                    >
                      {d.places.remove}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        usePlaces.getState().updateHelper(helper.id, {
                          canApprove: !helper.canApprove,
                        })
                      }
                      className="h-11 rounded-chip bg-peach px-4 text-[0.75rem] font-bold text-orange-deep transition-transform duration-150 active:scale-95"
                    >
                      {d.places.editHelper}
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  usePlaces.getState().addHelper({
                    name: d.places.newHelperName,
                    relation: d.places.newHelperRelation,
                    phone: '+91 ••••••••••',
                    whatsapp: true,
                    canApprove: false,
                  })
                }
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-card bg-surface px-4 text-[0.8125rem] font-semibold text-ink shadow-card transition-transform duration-150 active:scale-95"
              >
                <IconUserPlus size={15} className="text-success" stroke={2} />
                <span>{d.places.addHelper}</span>
              </button>
            </div>

            {/* Quick preview */}
            <div className="mb-4 rounded-card bg-surface p-4 shadow-card">
              <div className="mb-2.5 flex items-center gap-2">
                <IconMicrophone size={17} className="text-orange-deep" stroke={2} />
                <h3 className="eyebrow text-ink">{d.places.previewTitle}</h3>
              </div>
              <div className="mb-3 rounded-btn bg-surface-sunk p-3.5">
                <p className="text-[0.8125rem] font-medium leading-relaxed text-ink-soft">
                  <span className="font-bold text-orange-deep">{d.places.previewSpeak}</span> "{d.places.previewLine}"
                </p>
                <div className="mt-2 flex items-start gap-1.5 text-[0.6875rem] font-semibold leading-snug text-ink-mute">
                  <IconCircleCheck size={14} className="mt-px shrink-0 text-success" stroke={2} />
                  <span>
                    {d.places.previewAuto}{' '}<strong className="text-ink">{(places.find((p) => p.isDefault) ?? places[0])?.line1 ?? '—'}</strong>{' '}{d.places.previewPicks}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[0.6875rem] font-semibold text-muted">{d.places.shortcutChips}</span>
                {places
                  .filter((place) => place.shortcut)
                  .map((place) => (
                    <span
                      key={place.id}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-chip px-2.5 py-1 text-[0.6875rem] font-bold',
                        place.tone === 'purple'
                          ? 'bg-indigo-wash text-indigo'
                          : place.tone === 'gray'
                            ? 'bg-canvas-deep text-ink-mute'
                            : 'bg-peach text-orange-deep',
                      )}
                    >
                      {place.tone === 'purple' ? (
                        <IconHeart size={11} fill="currentColor" stroke={2.4} />
                      ) : place.tone === 'gray' ? (
                        <IconBuilding size={11} stroke={2.4} />
                      ) : (
                        <IconHome size={11} stroke={2.4} />
                      )}{' '}
                      {place.nickname} ({place.locality})
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
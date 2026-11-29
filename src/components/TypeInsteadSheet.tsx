import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { IconChevronRight, IconMicrophone, IconX } from '@tabler/icons-react'
import { useDict } from '@/lib/i18n'
import { ingestText } from '@/lib/flow'
import { cn } from '@/lib/cn'

const MAX = 300

/**
 * Text fallback, mirroring the Stitch "text-input-drawer" design exactly.
 * It goes through the identical intent pipeline, so a user who cannot speak
 * gets the same complaint.
 */
export function TypeInsteadSheet({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const d = useDict()
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    setValue('')
    restoreFocusRef.current = document.activeElement as HTMLElement | null
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 260)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = originalOverflow
      restoreFocusRef.current?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  const submit = () => {
    const text = value.trim()
    if (!text) return
    onClose()
    ingestText(text)
  }

  const append = (phrase: string) => {
    setValue((current) => {
      const base = current.trim()
      if (!base) return phrase
      return `${base} ${phrase}`
    })
    inputRef.current?.focus()
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div
            className="absolute inset-0 bg-[#1B140F]/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="type-instead-title"
            className="relative z-10 flex max-h-[88vh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-sheet border-t border-line bg-canvas pb-[max(24px,env(safe-area-inset-bottom))] shadow-[0_-18px_60px_-24px_rgba(23,23,29,0.38)]"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <div className="flex w-full justify-center pb-1 pt-2.5">
              <div className="h-1 w-10 rounded-full bg-line-strong" />
            </div>

            <div className="flex items-start justify-between gap-2 border-b border-line px-5 pb-3.5 pt-1.5">
              <div className="min-w-0">
                <h2
                  id="type-instead-title"
                  className="deva flex flex-wrap items-center gap-1.5 text-[1.125rem] font-bold leading-snug tracking-tight text-ink"
                >
                  {d.textInput.title}
                  <span className="rounded-chip bg-orange-wash px-2 py-0.5 text-[0.6875rem] font-semibold text-orange-deep">
                    {d.textInput.badge}
                  </span>
                </h2>
                <p className="mt-1 text-[0.75rem] leading-snug text-muted">
                  {d.textInput.hint}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={d.actions.close}
                className="-mr-1.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-ink/[0.05] hover:text-ink active:scale-90"
              >
                <IconX size={18} stroke={2.4} />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              <div className="relative rounded-card border border-line bg-surface-sunk p-3.5 transition-[border-color,box-shadow] duration-150 focus-within:border-orange/60 focus-within:ring-2 focus-within:ring-orange/20">
                <label htmlFor="type-input" className="sr-only">
                  {d.textInput.title}
                </label>
                <textarea
                  id="type-input"
                  ref={inputRef}
                  value={value}
                  onChange={(event) => setValue(event.target.value.slice(0, MAX))}
                  placeholder={d.textInput.placeholder}
                  rows={4}
                  className="w-full resize-none border-none bg-transparent p-0 text-[0.875rem] leading-relaxed text-ink placeholder:text-muted focus:outline-none focus:ring-0"
                />
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-[0.6875rem] text-muted">
                  <div className="flex min-w-0 items-center gap-1.5 text-muted">
                    <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden />
                    <span className="truncate">{d.textInput.autoDetect}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setValue('')}
                      className="h-7 rounded-chip px-1 text-muted transition-colors duration-150 hover:text-ink"
                    >
                      {d.textInput.clear}
                    </button>
                    <span className="tabular font-medium">
                      {value.length}/{MAX}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted">
                    {d.textInput.quick}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {d.textInput.suggestions.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => append(phrase)}
                      className={cn(
                        'h-10 rounded-chip border border-line bg-surface px-3.5 text-[0.75rem] font-medium text-ink-soft transition-colors duration-150 hover:bg-surface-sunk active:scale-95',
                      )}
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5.5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={submit}
                  disabled={!value.trim()}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-btn bg-orange px-4 text-[0.875rem] font-bold text-white transition-transform duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
                >
                  <span>{d.textInput.continue}</span>
                  <IconChevronRight size={16} stroke={2.5} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-btn border border-line-strong bg-surface px-4 text-[0.75rem] font-semibold text-ink transition-colors duration-150 hover:bg-surface-sunk"
                >
                  <IconMicrophone size={16} className="text-orange-deep" fill="currentColor" aria-hidden />
                  <span>{d.textInput.backToVoice}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
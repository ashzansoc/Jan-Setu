import { useEffect, useState, type RefObject } from 'react'
import { IconChevronDown } from '@tabler/icons-react'

/**
 * A bouncing chevron in the bottom-right corner that tells the citizen there is
 * more to read below the fold.
 *
 * It shows only while the panel can still scroll, so it disappears on its own
 * once the bottom is reached, and it re-evaluates whenever `stepKey` changes
 * (each onboarding step has a different height). Tapping it scrolls a screenful.
 */
export function ScrollHint({
  target,
  stepKey,
}: {
  target: RefObject<HTMLElement | null>
  stepKey: string
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const panel = target.current
    if (!panel) return

    const update = () => {
      const remaining = panel.scrollHeight - panel.scrollTop - panel.clientHeight
      setVisible(remaining > 24)
    }

    update()
    panel.addEventListener('scroll', update, { passive: true })

    // Content grows after mount (fonts, images, dictation rows), which does not
    // resize the panel itself — watch the inner content too.
    const content = panel.firstElementChild
    const observer = new ResizeObserver(update)
    observer.observe(panel)
    if (content) observer.observe(content)

    return () => {
      panel.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [target, stepKey])

  if (!visible) return null

  return (
    <button
      type="button"
      aria-label="Scroll down"
      data-testid="scroll-hint"
      onClick={() => target.current?.scrollBy({ top: 260, behavior: 'smooth' })}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+1.25rem)] right-4 z-40 flex size-12 animate-bounce items-center justify-center rounded-full bg-primary text-on-primary shadow-lg shadow-primary/30 transition-transform active:scale-95"
    >
      <IconChevronDown size={22} strokeWidth={2.5} />
    </button>
  )
}
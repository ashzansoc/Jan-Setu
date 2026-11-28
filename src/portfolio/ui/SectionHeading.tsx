import type { ReactNode } from 'react'
import { Reveal } from './Reveal'

/** A centred section eyebrow: a small pill label above a heading. */
export function SectionHeading({
  eyebrow,
  title,
  lede,
  align = 'center',
  className = '',
}: {
  eyebrow?: string
  title: ReactNode
  lede?: ReactNode
  align?: 'center' | 'left'
  className?: string
}) {
  const center = align === 'center'
  return (
    <Reveal
      className={`${center ? 'mx-auto text-center' : 'text-left'} max-w-3xl ${className}`}
    >
      {eyebrow && (
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[color:var(--pf-line)] bg-white/70 px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[color:var(--pf-muted)] backdrop-blur">
          <span className="size-1.5 rounded-full bg-[color:var(--pf-orange)]" />
          {eyebrow}
        </span>
      )}
      <h2 className="pf-display text-[clamp(1.9rem,4.4vw,3.1rem)] text-[color:var(--pf-ink)]">
        {title}
      </h2>
      {lede && (
        <p
          className={`mt-5 text-[17px] leading-relaxed text-[color:var(--pf-muted)] ${
            center ? 'mx-auto max-w-2xl' : 'max-w-2xl'
          }`}
        >
          {lede}
        </p>
      )}
    </Reveal>
  )
}
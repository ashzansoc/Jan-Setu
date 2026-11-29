import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Small all-caps section label used down every list screen. */
export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <h2 className={cn('eyebrow', className)}>{children}</h2>
}

/** The standard content card: white, 20px radius, one soft shadow. */
export function Card({
  children,
  className,
  sunk,
}: {
  children: ReactNode
  className?: string
  sunk?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-card px-4 py-4',
        sunk ? 'bg-surface-sunk' : 'bg-surface shadow-card',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** A dashed placeholder for empty states — visibly not a real record. */
export function EmptyCard({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-card border border-dashed border-line-strong bg-surface/60 px-5 py-8 text-center',
        className,
      )}
    >
      {children}
    </div>
  )
}
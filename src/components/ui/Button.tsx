import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'ink' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  iconRight?: ReactNode
  full?: boolean
  /** Keep the label on one line even if it overflows its column. */
  nowrap?: boolean
}

/* Flat fills. The primary is a solid brand orange — no gradient — so the label
   contrast stays identical in every state. */
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-orange text-white hover:brightness-[1.04] active:brightness-95',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-surface-sunk',
  ghost: 'bg-transparent text-ink hover:bg-ink/[0.05]',
  ink: 'bg-ink text-white hover:bg-ink-soft',
  danger: 'bg-danger text-white hover:brightness-[1.04] active:brightness-95',
}

/* Every size clears the 44pt iOS touch target. */
const SIZES: Record<Size, string> = {
  sm: 'h-11 px-4 text-[0.875rem] rounded-btn gap-2',
  md: 'h-[52px] px-5 text-[1rem] rounded-btn gap-2.5',
  lg: 'h-[56px] px-6 text-[1rem] rounded-btn gap-3',
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  full,
  nowrap,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex select-none items-center justify-center font-semibold',
        'transition-[transform,filter,background-color,box-shadow] duration-150 ease-[var(--ease-out-soft)]',
        'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        full && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      <span className={nowrap ? 'whitespace-nowrap' : 'truncate'}>{children}</span>
      {iconRight}
    </button>
  )
}
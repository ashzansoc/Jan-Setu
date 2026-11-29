import type { ReactNode } from 'react'
import { IconTrafficCone, IconDroplet, IconFileText, IconBulb, IconTrash, IconWaveSine, IconBolt } from '@tabler/icons-react'
import type { Category, ComplaintStatus } from '@/lib/complaints/types'
import { useDict } from '@/lib/i18n'
import { cn } from '@/lib/cn'

const CATEGORY_ICON: Record<Category, typeof IconTrash> = {
  sanitation: IconTrash,
  streetlight: IconBulb,
  water: IconDroplet,
  road: IconTrafficCone,
  drainage: IconWaveSine,
  electricity: IconBolt,
  other: IconFileText,
}

const CATEGORY_TONE: Record<Category, string> = {
  sanitation: 'bg-success-wash text-success',
  streetlight: 'bg-warn-wash text-warn',
  water: 'bg-info-wash text-info',
  road: 'bg-canvas-deep text-ink-mute',
  drainage: 'bg-indigo-wash text-indigo',
  electricity: 'bg-warn-wash text-warn',
  other: 'bg-canvas-deep text-ink-mute',
}

export function CategoryIcon({
  category,
  size = 40,
  className,
}: {
  category: Category
  size?: number
  className?: string
}) {
  const Icon = CATEGORY_ICON[category]
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-[12px]', CATEGORY_TONE[category], className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon size={Math.round(size * 0.47)} stroke={2} />
    </span>
  )
}

/* Status colour is never the only signal — every badge also carries its label. */
const STATUS_TONE: Record<ComplaintStatus, string> = {
  draft: 'bg-orange-wash text-orange-deep',
  awaiting_approval: 'bg-orange-wash text-orange-deep',
  approved: 'bg-indigo-wash text-indigo',
  submitted: 'bg-danger-wash text-danger',
  acknowledged: 'bg-indigo-wash text-indigo',
  in_progress: 'bg-indigo-wash text-indigo',
  resolved: 'bg-success-wash text-success',
  assisted_filing: 'bg-warn-wash text-warn',
  user_confirmed_submission: 'bg-success-wash text-success',
  reopened: 'bg-danger-wash text-danger',
  rejected: 'bg-canvas-deep text-ink-mute',
  failed: 'bg-danger-wash text-danger',
}

export function StatusBadge({
  status,
  className,
}: {
  status: ComplaintStatus
  className?: string
}) {
  const d = useDict()
  return (
    <span
      className={cn(
        'shrink-0 whitespace-nowrap rounded-chip px-2.5 py-[3px] text-[0.6875rem] font-bold',
        STATUS_TONE[status],
        className,
      )}
    >
      {d.lifecycle[status]}
    </span>
  )
}

export function SectionHeader({
  children,
  action,
  className,
}: {
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('safe-x mb-2.5 flex items-center justify-between gap-3', className)}>
      <h2 className="eyebrow">{children}</h2>
      {action}
    </div>
  )
}

/** Small meta line: pin + text, or the same shape with any leading icon. */
export function MetaLine({
  icon,
  children,
  className,
}: {
  icon: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <p className={cn('flex items-center gap-1.5 text-[0.8125rem] leading-snug text-muted', className)}>
      <span className="shrink-0 text-faint">{icon}</span>
      <span className="truncate">{children}</span>
    </p>
  )
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-line', className)} aria-hidden />
}

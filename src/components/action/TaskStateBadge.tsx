import {IconCircleCheck, IconCircleDashed, IconCircleMinus, IconClock, IconX} from '@tabler/icons-react'
import type { TaskState, VerificationStatus } from '@/lib/action/types'
import { useDict } from '@/lib/i18n'
import { cn } from '@/lib/cn'

const TONE: Record<TaskState, string> = {
  received: 'bg-canvas-deep text-ink-mute',
  understanding: 'bg-orange-wash text-orange-deep',
  researching: 'bg-orange-wash text-orange-deep',
  planning: 'bg-orange-wash text-orange-deep',
  waiting_for_information: 'bg-warn-wash text-warn',
  ready_to_execute: 'bg-info-wash text-info',
  executing: 'bg-indigo-wash text-indigo',
  waiting_for_user: 'bg-warn-wash text-warn',
  waiting_for_approval: 'bg-warn-wash text-warn',
  verifying: 'bg-info-wash text-info',
  completed: 'bg-success-wash text-success',
  partially_completed: 'bg-warn-wash text-warn',
  failed: 'bg-danger-wash text-danger',
  cancelled: 'bg-canvas-deep text-ink-mute',
}

export function TaskStateBadge({ state, className }: { state: TaskState; className?: string }) {
  const d = useDict()
  const label = d.action.states[state] ?? state
  return (
    <span
      className={cn(
        'shrink-0 whitespace-nowrap rounded-chip px-2.5 py-[3px] text-[0.6875rem] font-bold',
        TONE[state],
        className,
      )}
    >
      {label}
    </span>
  )
}

export function VerificationBadge({
  status,
  className,
}: {
  status: VerificationStatus
  className?: string
}) {
  const d = useDict()
  const label = d.action.verification[status] ?? status
  const Icon =
    status === 'verified'
      ? IconCircleCheck
      : status === 'failed'
        ? IconX
        : status === 'unknown'
          ? IconCircleDashed
          : IconCircleMinus
  const tone =
    status === 'verified'
      ? 'text-success'
      : status === 'failed'
        ? 'text-[#A63A2C]'
        : status === 'partially_verified'
          ? 'text-[#9A6A10]'
          : 'text-muted'
  return (
    <span className={cn('inline-flex items-center gap-1 text-[11.5px] font-semibold', tone, className)}>
      <Icon size={13} strokeWidth={2.4} />
      {label}
    </span>
  )
}

export function StepDot({ status }: { status: 'done' | 'current' | 'pending' | 'failed' }) {
  const Icon =
    status === 'done'
      ? IconCircleCheck
      : status === 'failed'
        ? IconX
        : status === 'current'
          ? IconClock
          : IconCircleDashed
  const tone =
    status === 'done'
      ? 'text-success'
      : status === 'failed'
        ? 'text-[#A63A2C]'
        : status === 'current'
          ? 'text-orange'
          : 'text-muted/60'
  return <Icon size={16} strokeWidth={2} className={tone} aria-hidden />
}
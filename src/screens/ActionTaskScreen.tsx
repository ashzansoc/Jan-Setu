import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  IconPlayerPlay,
  IconPlayerPause,
  IconSquare,
  IconFileText,
  IconMail,
} from '@tabler/icons-react'
import { ScreenShell } from '@/components/layout/ScreenShell'
import { ActionPlanList } from '@/components/action/ActionPlanList'
import { HandoffSheet } from '@/components/action/HandoffSheet'
import { TaskStateBadge, VerificationBadge } from '@/components/action/TaskStateBadge'
import { Button } from '@/components/ui/Button'
import { useActions } from '@/lib/action/store'
import { cancelTask, pauseTask, resumeTask } from '@/lib/action/executor'
import { progressOf } from '@/lib/action/status'
import { useDict } from '@/lib/i18n'
import { formatClock, relativeTime } from '@/lib/format'
import { cn } from '@/lib/cn'

export function ActionTaskScreen() {
  const { id } = useParams<{ id: string }>()
  const d = useDict()
  const task = useActions((s) => s.tasks.find((item) => item.id === id))
  const hydrate = useActions((s) => s.hydrate)

  useEffect(() => {
    hydrate()
  }, [hydrate])

  if (!task) {
    return (
      <ScreenShell title={d.action.title} backTo="/actions">
        <p className="safe-x py-10 text-center text-[0.875rem] text-muted">{d.action.empty}</p>
      </ScreenShell>
    )
  }

  const progress = Math.round(progressOf(task) * 100)
  const done = task.state === 'completed' || task.state === 'partially_completed'
  const failed = task.state === 'failed'
  const canResume =
    Boolean(task.paused) || task.state === 'ready_to_execute' || task.state === 'waiting_for_user'

  return (
    <ScreenShell
      title={d.action.title}
      subtitle={d.action.states[task.state]}
      backTo="/actions"
      action={<TaskStateBadge state={task.state} className="mr-1" />}
    >
      <div className="safe-x">
        <div className="rounded-card bg-surface p-4 shadow-card">
          <p className="text-[0.9375rem] font-bold leading-snug text-ink">
            {task.intent?.goals.map((goal) => goal.description).join(' + ') ?? d.action.newTask}
          </p>
          {task.intent?.entities.department && (
            <p className="mt-1 text-[0.8125rem] text-muted">{task.intent.entities.department}</p>
          )}

          <div className="mt-3.5 flex items-center gap-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas-deep">
              <div
                className={cn(
                  'h-full rounded-full transition-[width] duration-500',
                  failed ? 'bg-danger' : done ? 'bg-success' : 'bg-orange',
                )}
                style={{ width: `${Math.max(4, progress)}%` }}
              />
            </div>
            <span className="shrink-0 text-[0.75rem] font-semibold tabular text-muted">
              {d.action.progress} {progress}%
            </span>
          </div>

          {task.reason && (
            <p
              className={cn(
                'mt-3.5 rounded-btn px-3.5 py-2.5 text-[0.8125rem] leading-relaxed',
                failed ? 'bg-danger-wash text-danger' : 'bg-warn-wash text-warn',
              )}
            >
              {task.reason}
            </p>
          )}

          {task.result && (
            <div className="mt-3.5 rounded-btn bg-surface-sunk px-3.5 py-3">
              <VerificationBadge status={task.result.status} />
              <p className="mt-1.5 text-[0.75rem] text-muted">
                {task.result.method}
                {task.result.reason ? ` · ${task.result.reason}` : ''}
              </p>
              {Object.entries(task.result.evidence).length > 0 && (
                <dl className="mt-2 space-y-1">
                  {Object.entries(task.result.evidence).map(([key, value]) => (
                    <div key={key} className="flex gap-2 text-[0.75rem]">
                      <dt className="shrink-0 text-muted">{key}</dt>
                      <dd className="min-w-0 flex-1 truncate font-semibold text-ink-soft">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}

          {(task.complaintId || task.emailMessageId) && (
            <div className="mt-3.5 flex flex-wrap gap-2">
              {task.complaintId && (
                <Link
                  to={`/complaints/${task.complaintId}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-chip bg-peach px-3.5 text-[0.75rem] font-semibold text-orange-deep"
                >
                  <IconFileText size={13} strokeWidth={2} />
                  {d.action.openComplaint}
                </Link>
              )}
              {task.emailMessageId && (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-chip bg-success-wash px-3.5 text-[0.75rem] font-semibold text-success">
                  <IconMail size={13} strokeWidth={2} />
                  <span className="tabular">{task.emailMessageId.slice(0, 18)}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {task.plan && (
          <>
            <h2 className="eyebrow mt-6 px-1">{d.action.plan}</h2>
            <div className="mt-2.5 rounded-card bg-surface p-4 shadow-card">
              <ActionPlanList plan={task.plan} currentStepId={task.currentStepId} />
            </div>
          </>
        )}

        <h2 className="eyebrow mt-6 px-1">{d.detail.timeline}</h2>
        <ul className="mt-2.5 overflow-hidden rounded-card bg-surface shadow-card">
          {task.events.slice(-12).map((event, index) => (
            <li
              key={`${event.id}-${index}`}
              className="flex items-start gap-2.5 border-b border-line px-4 py-3 last:border-b-0"
            >
              <span
                className={cn(
                  'mt-[6px] size-1.5 shrink-0 rounded-full',
                  event.status === 'failed'
                    ? 'bg-danger'
                    : event.status === 'waiting'
                      ? 'bg-warn'
                      : event.status === 'unknown'
                        ? 'bg-faint'
                        : 'bg-success',
                )}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.8125rem] font-medium leading-snug text-ink-soft">
                  {event.title}
                </span>
                {event.detail && (
                  <span className="mt-0.5 block truncate text-[0.6875rem] text-muted">{event.detail}</span>
                )}
              </span>
              <span className="shrink-0 text-[0.6875rem] tabular text-muted">
                {formatClock(event.at, 'en')}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-3.5 px-1 text-[0.6875rem] text-muted">
          {d.verification.updated(relativeTime(task.updatedAt, d))}
        </p>

        <div className="mt-5 grid gap-2.5 pb-2">
          {canResume && (
            <Button
              full
              size="lg"
              data-testid="resume-task"
              icon={<IconPlayerPlay size={16} fill="currentColor" stroke={0} />}
              onClick={() => void resumeTask(task.id)}
            >
              {d.action.resume}
            </Button>
          )}
          {!task.paused && task.state === 'executing' && (
            <Button
              full
              variant="secondary"
              size="lg"
              data-testid="pause-task"
              icon={<IconPlayerPause size={16} strokeWidth={2} />}
              onClick={() => pauseTask(task.id)}
            >
              {d.action.pause}
            </Button>
          )}
          {!done && !task.paused && task.state !== 'cancelled' && (
            <Button
              full
              variant="ghost"
              size="md"
              icon={<IconSquare size={13} fill="currentColor" stroke={0} />}
              onClick={() => cancelTask(task.id)}
            >
              {d.action.cancelTask}
            </Button>
          )}
          {done && task.result?.status !== 'verified' && (
            <p className="px-1 text-center text-[0.6875rem] leading-relaxed text-muted">
              {d.action.sandboxNote}
            </p>
          )}
        </div>
      </div>

      <HandoffSheet task={task} />
    </ScreenShell>
  )
}
import { NavLink } from 'react-router-dom'
import { IconFileText, IconHistory, IconHome, IconListCheck, IconUser } from '@tabler/icons-react'
import { useDict } from '@/lib/i18n'
import { useComplaints } from '@/state/complaints'
import { useActions } from '@/lib/action/store'
import { cn } from '@/lib/cn'

const ITEMS = [
  { to: '/', icon: IconHome, key: 'home' as const, end: true },
  { to: '/complaints', icon: IconFileText, key: 'complaints' as const, end: false, dot: 'complaints' as const },
  { to: '/replay', icon: IconHistory, key: 'replay' as const, end: false },
  { to: '/actions', icon: IconListCheck, key: 'actions' as const, end: false, dot: 'actions' as const },
  { to: '/profile', icon: IconUser, key: 'profile' as const, end: false },
]

export function BottomNav() {
  const d = useDict()
  const hasComplaints = useComplaints((s) => s.complaints.length > 0)
  const hasOpenTask = useActions(
    (s) => s.tasks.some((task) => task.state !== 'completed' && task.state !== 'cancelled' && task.state !== 'failed'),
  )

  return (
    <nav
      aria-label={d.nav.primary}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(10px,env(safe-area-inset-bottom))]"
    >
      {/* Content scrolls under the bar; this fades it out instead of letting
          text run visibly beneath the pill. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -top-5 bg-gradient-to-t from-canvas via-canvas/90 to-transparent"
      />
      <div className="pointer-events-auto relative grid w-full max-w-[460px] grid-cols-5 gap-0.5 rounded-[22px] bg-surface/95 p-1.5 shadow-nav backdrop-blur-md">
        {ITEMS.map(({ to, icon: Icon, key, end, dot }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                // 56px tall keeps every tab well past the 44pt minimum.
                'relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-[16px] px-0.5',
                'transition-[transform,color,background-color] duration-150 ease-[var(--ease-out-soft)] active:scale-90',
                isActive ? 'text-orange' : 'text-muted hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute inset-0 -z-10 rounded-[16px] bg-orange/[0.09]" aria-hidden />
                )}
                <span className="relative">
                  <Icon
                    size={21}
                    stroke={isActive ? 2.4 : 1.9}
                    fill={isActive && (key === 'home' || key === 'profile') ? 'currentColor' : 'none'}
                  />
                  {dot === 'complaints' && hasComplaints && (
                    <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full border-[1.5px] border-surface bg-coral" />
                  )}
                  {dot === 'actions' && hasOpenTask && (
                    <span className="absolute -right-1 -top-0.5 size-[7px] rounded-full border-[1.5px] border-surface bg-coral" />
                  )}
                </span>
                <span
                  className={cn(
                    'text-[0.75rem] leading-none',
                    isActive ? 'font-bold' : 'font-medium',
                  )}
                >
                  {d.nav[key]}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
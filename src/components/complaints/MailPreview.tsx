import { IconMail, IconShieldLock } from '@tabler/icons-react'
import { useConversation } from '@/state/conversation'
import { useDict } from '@/lib/i18n'
import { describeFields } from '@/lib/complaint/fields'

/**
 * Email preview with an honest delivery status.
 *
 * The draft is shown in full and can be opened in the device's mail app. When
 * no SMTP credentials are configured the status says so — a sent confirmation
 * is never shown.
 */
export function MailPreview({ onClose }: { onClose: () => void }) {
  const { draft, research, fields } = useConversation()
  const d = useDict()
  const to = research?.email ?? ''
  const subject = draft ? `${draft.problem} — ${draft.location}` : ''
  const body = [describeFields(fields), draft?.description ?? ''].filter(Boolean).join('\n\n')
  const mailto = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4">
      <div className="w-full max-w-[460px] rounded-3xl bg-surface p-5">
        <div className="flex items-center gap-2">
          <IconMail size={18} className="text-primary" />
          <p className="text-[15px] font-bold text-ink">{d.channel.options.mail.title}</p>
        </div>

        <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-muted">
          {to || 'No verified recipient'}
        </p>
        <p className="mt-1 text-[13px] font-semibold text-ink">{subject}</p>
        <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-surface-low p-3 text-[12px] leading-snug text-ink">
          {body}
        </pre>

        <div className="mt-3 flex items-center gap-2 rounded-xl bg-surface-container p-3">
          <IconShieldLock size={16} className="shrink-0 text-secondary" />
          <p className="text-[12px] leading-snug text-muted">
            Email delivery not configured. The draft is ready — open it in your mail app or configure SMTP.
          </p>
        </div>

        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="h-12 flex-1 rounded-xl bg-surface-container text-[14px] font-semibold text-ink">
            {d.actions.close}
          </button>
          <a
            href={mailto}
            className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary text-[14px] font-bold text-on-primary"
          >
            Open mail app
          </a>
        </div>
      </div>
    </div>
  )
}
/**
 * Email delivery — server side only.
 *
 * Credentials come from the environment (SMTP_URL or SMTP_HOST/PORT/USER/PASS).
 * When they are absent the route answers 501 with the exact missing variable,
 * so the app can say "not configured" instead of pretending a mail was sent.
 */
import nodemailer from 'nodemailer'

export interface SendMailInput {
  to: string
  subject: string
  body: string
}

export function isMailConfigured(): boolean {
  return Boolean(process.env.SMTP_URL || (process.env.SMTP_HOST && process.env.SMTP_USER))
}

export function missingMailConfig(): string {
  if (process.env.SMTP_URL) return ''
  const missing: string[] = []
  if (!process.env.SMTP_HOST) missing.push('SMTP_HOST')
  if (!process.env.SMTP_USER) missing.push('SMTP_USER')
  if (!process.env.SMTP_PASS) missing.push('SMTP_PASS')
  return missing.join(',')
}

export async function sendMail(input: SendMailInput): Promise<{ ok: true; messageId: string } | { ok: false; reason: string }> {
  if (!isMailConfigured()) return { ok: false, reason: `not-configured: ${missingMailConfig()}` }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to)) return { ok: false, reason: 'invalid-recipient' }

  const transport = process.env.SMTP_URL
    ? nodemailer.createTransport(process.env.SMTP_URL)
    : nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })

  try {
    const info = await transport.sendMail({
      from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
      to: input.to,
      subject: input.subject,
      text: input.body,
    })
    return { ok: true, messageId: info.messageId }
  } catch (error) {
    return { ok: false, reason: (error as Error).message.slice(0, 160) }
  }
}
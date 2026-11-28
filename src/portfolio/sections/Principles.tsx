import {
  IconShieldCheck,
  IconLock,
  IconRoute,
  IconEyeCheck,
  IconLanguage,
  IconPlugConnected,
  type TablerIcon,
} from '@tabler/icons-react'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'

const PRINCIPLES: { icon: TablerIcon; title: string; body: string }[] = [
  {
    icon: IconShieldCheck,
    title: 'Consent is explicit',
    body: 'Nothing external happens without a recorded yes, bound to the exact payload. Change the payload, re-ask.',
  },
  {
    icon: IconEyeCheck,
    title: 'Never fake success',
    body: 'Prepared, submitted, acknowledged and resolved stay distinct. No screen claims a verification it did not receive.',
  },
  {
    icon: IconRoute,
    title: 'Reasoning ≠ execution',
    body: 'The model proposes; validated tools with declared risk dispose. The two layers never blur.',
  },
  {
    icon: IconLock,
    title: 'Private by default',
    body: 'Speech and storage run on-device. The original transcript is preserved for the citizen to review.',
  },
  {
    icon: IconLanguage,
    title: 'Multilingual, code-switched',
    body: 'Hindi, English, Hinglish, Bengali, Tamil — real Indian speech, not commands. Confidence + clarification.',
  },
  {
    icon: IconPlugConnected,
    title: 'Swap in the real world',
    body: 'One Connector interface stands between the app and any municipal API. Sandbox today, live tomorrow.',
  },
]

export function Principles() {
  return (
    <section id="principles" className="relative scroll-mt-24 border-y border-[color:var(--pf-line)] bg-white/40 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="What we refuse to compromise"
          title={
            <>
              Built on principles, <span className="text-[color:var(--pf-coral)]">not promises.</span>
            </>
          }
          lede="Civic tech earns trust by what it refuses to do. These are the rules the architecture enforces — not aspirations on a slide."
        />

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map((p, i) => {
            const Icon = p.icon
            return (
              <Reveal key={p.title} delay={i * 60}>
                <article className="pf-lift flex h-full flex-col rounded-3xl border border-[color:var(--pf-line)] bg-[color:var(--pf-ivory)] p-6">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-[color:var(--pf-peach)] text-[color:var(--pf-coral)]">
                    <Icon size={24} stroke={2} />
                  </span>
                  <h3 className="mt-4 text-[17px] font-semibold text-[color:var(--pf-ink)]">{p.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--pf-muted)]">{p.body}</p>
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
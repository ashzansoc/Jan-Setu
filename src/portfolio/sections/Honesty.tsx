import { IconCircleCheck, IconAlertTriangle } from '@tabler/icons-react'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'

const REAL = [
  'Speech recognition, synthesis & mic levels',
  'Intent extraction, slot filling & clarification',
  'Consent, complaint generation & lifecycle',
  'Persistence & the full Voice Action Replay',
]

const SIMULATED = [
  'Municipal submission (sandbox connector)',
  'Assisted filing (real workflow, simulated dept.)',
  'Bengali / Tamil (voice only; UI is English)',
]

export function Honesty() {
  return (
    <section className="relative py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Radical honesty"
          title={
            <>
              What is real — and <span className="text-[color:var(--pf-coral)]">what is simulated.</span>
            </>
          }
          lede="A civic product must be honest about its own limits. The app says so in the UI, and so do we."
        />

        <div className="mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-3xl border border-[color:var(--pf-success,#16a477)]/25 bg-[color:var(--pf-success,#16a477)]/[0.06] p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[color:var(--pf-success,#16a477)] text-white">
                  <IconCircleCheck size={20} stroke={2.4} />
                </span>
                <h3 className="text-[16px] font-semibold text-[color:var(--pf-ink)]">Actually working</h3>
              </div>
              <ul className="mt-4 space-y-2.5">
                {REAL.map((r) => (
                  <li key={r} className="flex items-start gap-2.5 text-[14px] text-[color:var(--pf-ink-soft)]">
                    <IconCircleCheck size={17} stroke={2.4} className="mt-0.5 shrink-0 text-[color:var(--pf-success,#16a477)]" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="h-full rounded-3xl border border-[color:var(--pf-orange)]/25 bg-[color:var(--pf-orange)]/[0.06] p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[color:var(--pf-orange)] text-white">
                  <IconAlertTriangle size={20} stroke={2.2} />
                </span>
                <h3 className="text-[16px] font-semibold text-[color:var(--pf-ink)]">Simulated by design</h3>
              </div>
              <ul className="mt-4 space-y-2.5">
                {SIMULATED.map((r) => (
                  <li key={r} className="flex items-start gap-2.5 text-[14px] text-[color:var(--pf-ink-soft)]">
                    <IconAlertTriangle size={17} stroke={2.2} className="mt-0.5 shrink-0 text-[color:var(--pf-orange)]" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal className="mx-auto mt-8 max-w-4xl rounded-2xl border border-dashed border-[color:var(--pf-line-strong,#e7e1da)] bg-white/60 px-5 py-4 text-center">
          <p className="text-[13.5px] leading-relaxed text-[color:var(--pf-muted)]">
            No code path claims an official verification it did not receive. A sandbox record is always
            labelled <span className="font-semibold text-[color:var(--pf-ink-soft)]">“Demo status — simulated data”</span>,
            and no record can reach <span className="font-semibold text-[color:var(--pf-ink-soft)]">Resolved</span> without a real authority response.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
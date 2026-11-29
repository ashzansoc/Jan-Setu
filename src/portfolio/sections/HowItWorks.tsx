import {
  IconMicrophone,
  IconBrain,
  IconMessageQuestion,
  IconRoute,
  IconShieldCheck,
  IconSend,
  IconCircleCheck,
  IconHistory,
  type TablerIcon,
} from '@tabler/icons-react'
import { STAGES, type StageId } from '../pipeline'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'

const ICONS: Record<StageId, TablerIcon> = {
  speak: IconMicrophone,
  understand: IconBrain,
  clarify: IconMessageQuestion,
  plan: IconRoute,
  consent: IconShieldCheck,
  execute: IconSend,
  verify: IconCircleCheck,
  replay: IconHistory,
}

export function HowItWorks() {
  return (
    <section id="how" className="relative scroll-mt-24 border-y border-[color:var(--pf-line)] bg-white/40 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="The pipeline"
          title={
            <>
              Eight stages. <span className="text-[color:var(--pf-coral)]">One accountable outcome.</span>
            </>
          }
          lede="Most voice AI stops at “understand and respond”. Jansetu keeps going — through consent, execution and verification — so a citizen gets a result, not just a reply."
        />

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((stage, i) => {
            const Icon = ICONS[stage.id]
            return (
              <Reveal key={stage.id} delay={i * 60}>
                <article className="pf-lift group flex h-full flex-col rounded-3xl border border-[color:var(--pf-line)] bg-[color:var(--pf-ivory)] p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-[color:var(--pf-peach)] text-[color:var(--pf-coral)] transition-colors group-hover:bg-[color:var(--pf-orange)] group-hover:text-white">
                      <Icon size={22} stroke={2} />
                    </span>
                    <span className="pf-display text-[28px] text-[color:var(--pf-line-strong,#e7e1da)] transition-colors group-hover:text-[color:var(--pf-orange)]/40">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <h3 className="text-[17px] font-semibold text-[color:var(--pf-ink)]">{stage.label}</h3>
                    <span className="deva text-[13px] text-[color:var(--pf-muted)]">{stage.hi}</span>
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--pf-ink-soft)]">{stage.summary}</p>
                  <p className="mt-3 border-t border-[color:var(--pf-line)] pt-3 text-[12.5px] leading-relaxed text-[color:var(--pf-muted)]">
                    {stage.detail}
                  </p>
                </article>
              </Reveal>
            )
          })}
        </div>

        <Reveal className="mt-10 flex flex-col items-center justify-center gap-3 rounded-3xl border border-[color:var(--pf-line)] bg-gradient-to-r from-[color:var(--pf-peach)] to-[color:var(--pf-ivory)] px-6 py-7 text-center sm:flex-row sm:gap-6">
          <p className="text-[16px] font-medium text-[color:var(--pf-ink)]">
            “Technology should not require people to learn how to use it.”
          </p>
          <span className="hidden h-6 w-px bg-[color:var(--pf-line-strong,#e7e1da)] sm:block" />
          <p className="text-[16px] text-[color:var(--pf-muted)]">
            Technology should learn how people communicate.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
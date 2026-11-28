import { IconBrain, IconShieldLock, IconTool, IconDatabase, IconWorld, IconBrandReact } from '@tabler/icons-react'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'

const LAYERS = [
  {
    icon: IconBrain,
    name: 'Reasoning',
    tag: 'never executes',
    body: 'A deterministic Indic intent engine extracts slots and clarifications. A remote model is consulted only when unsure, and its output is schema-validated.',
  },
  {
    icon: IconShieldLock,
    name: 'Permission',
    tag: 'gates every action',
    body: 'Risk ≥ 2 requires explicit consent, recorded against the plan hash and payload fingerprint. A material change re-asks.',
  },
  {
    icon: IconTool,
    name: 'Execution',
    tag: 'goes through tools',
    body: 'Eleven tools declare schemas, risk, timeout, retry and verification. Local tools run offline; browser, email and HTTP hold credentials server-side.',
  },
  {
    icon: IconDatabase,
    name: 'Verification',
    tag: 'a value, not a label',
    body: 'Verified requires live evidence. A sandbox reference yields partially-verified with the reason spelled out. Durable state survives a restart.',
  },
]

export function Architecture() {
  return (
    <section className="relative py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Under the hood"
              title={
                <>
                  A clean line between <span className="text-[color:var(--pf-coral)]">thinking and doing.</span>
                </>
              }
              lede="Three separations hold everywhere in the codebase: reasoning never executes, execution goes through a connector interface, and verification is a value on the record."
            />
            <Reveal className="mt-8 flex flex-wrap gap-2">
              {[
                { icon: IconBrandReact, label: 'React 19' },
                { icon: IconWorld, label: 'TypeScript' },
                { icon: IconTool, label: 'Hono server' },
                { icon: IconDatabase, label: 'Local-first' },
              ].map((t) => {
                const Icon = t.icon
                return (
                  <span
                    key={t.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--pf-line)] bg-white px-3 py-1.5 text-[13px] font-medium text-[color:var(--pf-ink-soft)]"
                  >
                    <Icon size={15} stroke={2} /> {t.label}
                  </span>
                )
              })}
            </Reveal>
          </div>

          <div className="relative">
            <div className="absolute left-[22px] top-6 bottom-6 w-px bg-[color:var(--pf-line-strong,#e7e1da)]" aria-hidden />
            <ol className="space-y-3">
              {LAYERS.map((layer, i) => {
                const Icon = layer.icon
                return (
                  <Reveal as="li" key={layer.name} delay={i * 70} className="relative pl-14">
                    <span className="absolute left-0 top-1 flex size-11 items-center justify-center rounded-2xl border border-[color:var(--pf-line)] bg-[color:var(--pf-ivory)] text-[color:var(--pf-coral)]">
                      <Icon size={22} stroke={2} />
                    </span>
                    <div className="rounded-2xl border border-[color:var(--pf-line)] bg-white p-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-[15.5px] font-semibold text-[color:var(--pf-ink)]">{layer.name}</h3>
                        <span className="rounded-full bg-[color:var(--pf-peach)] px-2 py-0.5 text-[11px] font-semibold text-[color:var(--pf-coral)]">
                          {layer.tag}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[color:var(--pf-muted)]">{layer.body}</p>
                    </div>
                  </Reveal>
                )
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
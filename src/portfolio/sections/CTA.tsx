import { IconArrowRight, IconArrowUpRight, IconMicrophone } from '@tabler/icons-react'
import { Reveal } from '../ui/Reveal'

export function CTA() {
  return (
    <section className="relative overflow-hidden px-5 py-24 sm:px-8 sm:py-28">
      <Reveal className="mx-auto max-w-5xl">
        <div className="relative overflow-hidden rounded-[36px] bg-[color:var(--pf-ink)] px-6 py-14 text-center text-[color:var(--pf-ivory)] sm:px-12 sm:py-20">
          {/* glow */}
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[color:var(--pf-coral)]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-0 h-64 w-64 rounded-full bg-[color:var(--pf-orange)]/20 blur-3xl" />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-white/70">
              <IconMicrophone size={14} stroke={2.2} /> Speak, and it is done
            </span>
            <h2 className="pf-display mx-auto mt-6 max-w-2xl text-[clamp(2rem,5vw,3.4rem)] leading-[1.02]">
              One messy sentence.
              <br />
              One accountable outcome.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-[16.5px] leading-relaxed text-white/70">
              The apps are on their way to the stores. Until then, the whole thing runs right here —
              in your browser, in your language.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="/app.html?demo=1"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-[color:var(--pf-ivory)] px-7 py-3.5 text-[15.5px] font-semibold text-[color:var(--pf-ink)] transition-transform hover:scale-[1.02]"
              >
                Launch the live app
                <IconArrowUpRight size={18} stroke={2.2} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <a
                href="#demo"
                className="group inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-7 py-3.5 text-[15.5px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                Watch the flow
                <IconArrowRight size={18} stroke={2.2} className="transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
import { IconArrowUpRight, IconBrandGithub } from '@tabler/icons-react'

export function Footer() {
  return (
    <footer className="border-t border-[color:var(--pf-line)] bg-[color:var(--pf-ivory)]">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-10 md:flex-row md:items-end">
          <div className="max-w-md">
            <div className="flex items-center gap-2.5">
              <img src="/logo-transparent.png" alt="" className="h-9 w-auto rounded-[10px]" draggable={false} />
              <span className="pf-display text-[22px] tracking-tight">जनSETU</span>
            </div>
            <p className="mt-5 text-[15.5px] leading-relaxed text-[color:var(--pf-muted)]">
              A voice-to-action civic network for India. Built so technology learns how
              people communicate — not the other way around.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-12 gap-y-6">
            <div className="flex flex-col gap-2.5 text-[14.5px]">
              <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[color:var(--pf-muted)]">
                Explore
              </span>
              <a href="#demo" className="text-[color:var(--pf-ink-soft)] hover:text-[color:var(--pf-ink)]">Live demo</a>
              <a href="#how" className="text-[color:var(--pf-ink-soft)] hover:text-[color:var(--pf-ink)]">How it works</a>
              <a href="#replay" className="text-[color:var(--pf-ink-soft)] hover:text-[color:var(--pf-ink)]">Voice Replay</a>
            </div>
            <div className="flex flex-col gap-2.5 text-[14.5px]">
              <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[color:var(--pf-muted)]">
                Run it
              </span>
              <a
                href="/app.html?demo=1"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[color:var(--pf-ink-soft)] hover:text-[color:var(--pf-ink)]"
              >
                Open the app <IconArrowUpRight size={14} stroke={2.2} />
              </a>
              <span className="text-[color:var(--pf-muted)]">npm install &amp;&amp; npm run dev</span>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[color:var(--pf-line)] pt-6 text-[13px] text-[color:var(--pf-muted)] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Jansetu. A hackathon build — municipal submission is simulated by design.</p>
          <span className="inline-flex items-center gap-1.5">
            <IconBrandGithub size={15} stroke={2} />
            Crafted with React, TypeScript &amp; a lot of chai
          </span>
        </div>
      </div>
    </footer>
  )
}
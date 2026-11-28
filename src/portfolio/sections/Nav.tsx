import { useEffect, useState } from 'react'
import { IconArrowUpRight, IconMenu, IconX } from '@tabler/icons-react'

const LINKS = [
  { href: '#demo', label: 'Live demo' },
  { href: '#how', label: 'How it works' },
  { href: '#replay', label: 'Replay' },
  { href: '#principles', label: 'Principles' },
] as const

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-[color:var(--pf-line)] bg-[color:var(--pf-ivory)]/80 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5" aria-label="Jansetu home">
          <img
            src="/logo-transparent.png"
            alt=""
            className="h-8 w-auto rounded-[9px] object-contain"
            draggable={false}
          />
          <span className="pf-display text-[19px] tracking-tight text-[color:var(--pf-ink)]">
            जन<span className="text-[color:var(--pf-ink)]">SETU</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[14.5px] font-medium text-[color:var(--pf-ink-soft)] transition-colors hover:bg-[color:var(--pf-peach)] hover:text-[color:var(--pf-ink)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="/app.html?demo=1"
            target="_blank"
            rel="noopener noreferrer"
            className="group hidden items-center gap-1.5 rounded-full bg-[color:var(--pf-ink)] px-4 py-2.5 text-[14px] font-semibold text-[color:var(--pf-ivory)] transition-all hover:bg-[color:var(--pf-ink-deep)] sm:inline-flex"
          >
            Open the app
            <IconArrowUpRight size={16} stroke={2.2} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="inline-flex size-11 items-center justify-center rounded-full border border-[color:var(--pf-line)] bg-white/70 text-[color:var(--pf-ink)] md:hidden"
          >
            {open ? <IconX size={20} stroke={2.2} /> : <IconMenu size={20} stroke={2.2} />}
          </button>
        </div>
      </div>

      {/* Mobile sheet */}
      <div
        className={`overflow-hidden border-t border-[color:var(--pf-line)] bg-[color:var(--pf-ivory)]/95 backdrop-blur-xl transition-[max-height] duration-300 md:hidden ${
          open ? 'max-h-96' : 'max-h-0 border-t-0'
        }`}
      >
        <nav className="flex flex-col gap-1 px-5 py-4">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-3 text-[16px] font-medium text-[color:var(--pf-ink-soft)] hover:bg-[color:var(--pf-peach)]"
            >
              {link.label}
            </a>
          ))}
          <a
            href="/app.html?demo=1"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[color:var(--pf-ink)] px-4 py-3 text-[15px] font-semibold text-[color:var(--pf-ivory)]"
          >
            Open the live app <IconArrowUpRight size={16} stroke={2.2} />
          </a>
        </nav>
      </div>
    </header>
  )
}
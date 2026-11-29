import { IconArrowRight, IconArrowUpRight, IconShieldCheck, IconWorld } from '@tabler/icons-react'

const TICKER = [
  'बोलिए',
  'Speak',
  'समझें',
  'Understand',
  'पूछें',
  'Clarify',
  'अनुमति',
  'Consent',
  'करें',
  'Execute',
  'सत्यापित',
  'Verify',
]

export function Hero() {
  return (
    <section id="top" className="pf-wash pf-grain relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-32 sm:px-8 sm:pt-36 lg:pb-28 lg:pt-40">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
          {/* Copy */}
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--pf-line)] bg-white/70 px-3.5 py-1.5 text-[12.5px] font-semibold text-[color:var(--pf-ink-soft)] backdrop-blur">
              <span className="relative flex size-2">
                <span className="pf-pulse absolute inline-flex size-2 rounded-full" />
                <span className="relative inline-flex size-2 rounded-full bg-[color:var(--pf-coral)]" />
              </span>
              Voice-to-Action · Built for India
            </span>

            <h1 className="pf-display mt-6 text-[clamp(2.6rem,7vw,4.6rem)] text-[color:var(--pf-ink)]">
              Your voice.
              <br />
              Your rights.
              <br />
              <span className="bg-gradient-to-r from-[color:var(--pf-orange)] to-[color:var(--pf-coral)] bg-clip-text text-transparent">
                Your actions.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-[18px] leading-relaxed text-[color:var(--pf-ink-soft)] sm:text-[19px]">
              Jansetu turns a citizen speaking naturally — in Hindi, English, Hinglish,
              Bengali or Tamil — into a structured, consented, verifiable civic complaint.
              <span className="text-[color:var(--pf-muted)]"> Not a chatbot. An agent that acts.</span>
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#demo"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-[color:var(--pf-ink)] px-6 py-3.5 text-[15.5px] font-semibold text-[color:var(--pf-ivory)] shadow-[0_18px_40px_-18px_rgba(23,23,29,0.6)] transition-all hover:bg-[color:var(--pf-ink-deep)]"
              >
                See it work live
                <IconArrowRight size={18} stroke={2.2} className="transition-transform group-hover:translate-x-1" />
              </a>
              <a
                href="/app.html?demo=1"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--pf-line-strong,#e7e1da)] bg-white/70 px-6 py-3.5 text-[15.5px] font-semibold text-[color:var(--pf-ink)] backdrop-blur transition-all hover:bg-white"
              >
                Try the real app
                <IconArrowUpRight size={17} stroke={2.2} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13.5px] text-[color:var(--pf-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <IconWorld size={16} stroke={2} /> 5 languages
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IconShieldCheck size={16} stroke={2} /> Consent before every action
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-[color:var(--pf-success,#16a477)]" />
                Runs offline
              </span>
            </div>
          </div>

          {/* Phone visual */}
          <div className="relative z-10 mx-auto w-full max-w-[340px] lg:max-w-[360px]">
            <div className="absolute -inset-6 -z-10 rounded-[60px] bg-gradient-to-b from-[color:var(--pf-peach)] to-transparent blur-2xl" />
            <div className="pf-phone">
              <div className="pf-phone-notch" />
              <div className="pf-phone-screen aspect-[9/19] w-full">
                <img
                  src="/jansetu-native-app.png"
                  alt="The Jansetu app: a citizen's home screen with the voice orb and active complaint"
                  className="size-full object-cover"
                  loading="eager"
                />
              </div>
            </div>

            {/* Floating quote card */}
            <div className="absolute -left-4 bottom-10 hidden max-w-[220px] rounded-2xl border border-[color:var(--pf-line)] bg-white/90 p-4 shadow-[0_24px_50px_-24px_rgba(23,23,29,0.35)] backdrop-blur sm:block lg:-left-10">
              <p className="text-[13.5px] leading-snug text-[color:var(--pf-ink)]">
                “Naali band hai, paani jama ho raha hai…”
              </p>
              <p className="mt-2 text-[11.5px] font-medium uppercase tracking-wide text-[color:var(--pf-muted)]">
                Spoken · 20 seconds · Hinglish
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Language ticker */}
      <div className="relative border-y border-[color:var(--pf-line)] bg-white/50 py-4 backdrop-blur">
        <div className="flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div className="pf-marquee flex shrink-0 items-center gap-8 pr-8">
            {[...TICKER, ...TICKER].map((word, i) => (
              <span key={i} className="flex items-center gap-8">
                <span
                  className={`whitespace-nowrap text-[15px] font-medium text-[color:var(--pf-ink-soft)] ${
                    i % 2 === 0 ? 'deva' : ''
                  }`}
                >
                  {word}
                </span>
                <span className="size-1.5 rounded-full bg-[color:var(--pf-orange)]/60" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
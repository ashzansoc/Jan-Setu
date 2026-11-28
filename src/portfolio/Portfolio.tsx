import { Nav } from './sections/Nav'
import { Hero } from './sections/Hero'
import { LiveDemo } from './sections/LiveDemo'
import { HowItWorks } from './sections/HowItWorks'
import { Replay } from './sections/Replay'
import { Principles } from './sections/Principles'
import { Architecture } from './sections/Architecture'
import { Honesty } from './sections/Honesty'
import { CTA } from './sections/CTA'
import { Footer } from './sections/Footer'

/**
 * The public Jansetu portfolio.
 *
 * A warm, editorial one-pager that frames the product and — crucially — runs the
 * real app live in a phone frame (`#demo`). The marketing is a shell; the actual
 * React app is loaded in an iframe from `/app.html?demo=1`, so what visitors try
 * is the genuine build, not a recording.
 */
export default function Portfolio() {
  return (
    <div className="pf min-h-svh">
      <Nav />
      <main>
        <Hero />
        <LiveDemo />
        <HowItWorks />
        <Replay />
        <Principles />
        <Architecture />
        <Honesty />
        <CTA />
      </main>
      <Footer />
    </div>
  )
}
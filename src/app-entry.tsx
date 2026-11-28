/**
 * App entry for the embedded live demo (`/app?demo=1`).
 *
 * The portfolio at `/` renders the marketing site; this entry renders the real
 * JANSETU app full-bleed for the phone-frame iframe. The only difference from
 * the normal boot is `applyDemoDefaults()`, which skips onboarding so a visitor
 * lands on a ready Home screen.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import App from './App'
import { applyDemoDefaults } from '@/lib/demo'
import './styles/index.css'

if (Capacitor.isNativePlatform()) {
  StatusBar.setOverlaysWebView({ overlay: true })
  StatusBar.setStyle({ style: Style.Light })
  StatusBar.setBackgroundColor({ color: '#FAF8F5' })
}

applyDemoDefaults()

const container = document.getElementById('root')
if (!container) throw new Error('Root element missing')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
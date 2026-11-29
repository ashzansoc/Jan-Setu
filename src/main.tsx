import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Portfolio from './portfolio/Portfolio'
import App from './App'
import './styles/index.css'

const container = document.getElementById('root')
if (!container) throw new Error('Root element missing')

/**
 * `/` is the public portfolio site, but the packaged app loads the same entry.
 * Picking the app inside the native shell keeps one document and avoids a
 * redirect (which the WebView can cache and replay).
 */
function isNative(): boolean {
  const native = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
  return native?.isNativePlatform?.() === true
}

createRoot(container).render(
  <StrictMode>
    {isNative() ? <App /> : <Portfolio />}
  </StrictMode>,
)
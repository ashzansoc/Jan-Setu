/**
 * Demo / embed mode for the live portfolio.
 *
 * When the app is opened with `?demo=1` (the portfolio embeds it in a phone
 * frame), skip the five-step onboarding and start from a ready Home screen so a
 * visitor can try the real product immediately — no sign-in, no setup.
 *
 * This runs before React mounts. It only touches the two persisted zustand
 * stores; it never fakes a submission or a verification. The complaint the
 * visitor files is a real sandbox record, labelled as simulated in the UI.
 */
import { useSettings } from '@/state/settings'
import { useComplaints } from '@/state/complaints'

export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('demo') === '1'
}

/** Idempotent: safe to call on every boot in demo mode. */
export function applyDemoDefaults(): void {
  if (!isDemoMode()) return

  const settings = useSettings.getState()
  if (!settings.onboarded) {
    settings.completeOnboarding()
    if (!settings.name) settings.setName('Kamla Devi')
  }

  // Hydrate the local repository and seed the demo complaints once, so Home has
  // something real to show (an awaiting-approval draft, an in-flight record).
  const store = useComplaints.getState()
  store.hydrate()
  if (store.complaints.length === 0) {
    void import('@/lib/complaints/seed').then(({ createSeedComplaints }) => {
      useComplaints.setState({ complaints: createSeedComplaints() })
    })
  }
}
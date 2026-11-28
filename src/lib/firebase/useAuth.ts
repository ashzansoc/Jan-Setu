import { useCallback, useEffect, useState } from 'react'
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { getFirebaseAuth } from './client'
import { Capacitor } from '@capacitor/core'
import JansetuGoogleSignIn from '@jansetu/google-sign-in'

export interface AuthState {
  user: User | null
  /** True until Firebase has reported the initial auth state. */
  loading: boolean
  error: string | null
  /** Resolves true only when the citizen actually signed in. */
  signInGoogle: () => Promise<boolean>
  signInGuest: () => Promise<void>
  signOut: () => Promise<void>
}

/**
 * The signed-in citizen.
 *
 * Production-grade notes:
 * - `browserLocalPersistence` keeps the session across reloads/relaunches.
 * - Google sign-in uses the native account sheet on iOS/Android (Google blocks
 *   OAuth in embedded WebViews) and a popup on the web, falling back to a
 *   full-page redirect when the popup is blocked. `getRedirectResult` completes
 *   a redirect flow on the next load.
 * - Errors are surfaced as short human strings, never thrown, so a failed
 *   sign-in cannot break the screen.
 */
export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(() => getFirebaseAuth().currentUser)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const auth = getFirebaseAuth()
    // Native builds skip both of these. `browserLocalPersistence` never settles
    // inside the iOS WKWebView, and a pending auth op holds Firebase's queue
    // open, which blocks every later sign-in. The redirect flow cannot complete
    // natively either.
    if (!Capacitor.isNativePlatform()) {
      void setPersistence(auth, browserLocalPersistence).catch(() => {})
      void getRedirectResult(auth).catch((cause) => {
        const msg = friendlyAuthError(cause)
        if (msg) setError(msg)
      })
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (next) => {
        setUser(next)
        setLoading(false)
      },
      () => setLoading(false),
    )
    return unsubscribe
  }, [])

  const signInGoogle = useCallback(async () => {
    setError(null)
    setLoading(true)
    const auth = getFirebaseAuth()
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    try {
      // A WebView cannot host the popup, and Google refuses to run OAuth in an
      // embedded WebView at all, so the JS redirect flow can never complete on
      // a native build. iOS uses the native Google sheet and exchanges the ID
      // token it returns for a Firebase credential.
      if (Capacitor.getPlatform() === 'ios') {
        // Never touch persistence here: `setPersistence` hangs on WKWebView and
        // a pending persistence op blocks `signInWithCredential` behind it.
        // The timeout guards against a sheet whose promise never settles.
        const result = await withTimeout(JansetuGoogleSignIn.signIn(), 20000, 'google-sheet-timeout')
        const credential = GoogleAuthProvider.credential(result.idToken)
        // The exchange is one small HTTP call; if it has not settled in 15s
        // something is wedged and the citizen deserves to be told, not left
        // with a grey button.
        await withTimeout(signInWithCredential(auth, credential), 15000, 'credential-timeout')
        return true
      }
      await setPersistence(auth, browserLocalPersistence).catch(() => {})
      if (Capacitor.isNativePlatform()) {
        // Android has no native Google sheet wired yet; say so instead of
        // leaving the button greyed out while a redirect that cannot complete.
        setError(
          'Google sign-in is not available in the Android build yet. Continue without an account — your complaints still work on this device.',
        )
        return false
      }
      await signInWithPopup(auth, provider)
      return true
    } catch (cause) {
      const message = (cause as { message?: string } | null)?.message ?? ''
      if (message === 'redirect-unavailable' || message === 'google-sheet-timeout') {
        setError(
          'Google sign-in did not complete inside the app. Continue without an account — your complaints still work on this device.',
        )
        return false
      }
      if (message === 'credential-timeout') {
        setError(
          'Google accepted the account but the app could not finish signing in. Please try again.',
        )
        return false
      }
      const code = (cause as { code?: string } | null)?.code ?? ''
      // Popup blocked / unsupported (common in webviews) → redirect instead.
      if (
        code.includes('popup-blocked') ||
        code.includes('popup-closed') ||
        code.includes('operation-not-supported') ||
        code.includes('cancelled-popup-request')
      ) {
        try {
          await signInWithRedirect(auth, provider)
          return true
        } catch (redirectCause) {
          setError(friendlyAuthError(redirectCause))
          return false
        }
      } else {
        // Never swallow the failure: an unrecognised cause (the native plugin
        // rejects with a plain message, no Firebase code) must still reach the
        // citizen, otherwise the button just resets and nothing explains why.
        setError(friendlyAuthError(cause) ?? readableCause(cause))
      }
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const signInGuest = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      await signInAnonymously(getFirebaseAuth())
    } catch (cause) {
      setError(friendlyAuthError(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    setError(null)
    try {
      // Clear the native Google session too, otherwise the account picker
      // silently signs the same citizen back in on the next attempt.
      if (Capacitor.getPlatform() === 'ios') {
        await JansetuGoogleSignIn.signOut().catch(() => {})
      }
      await firebaseSignOut(getFirebaseAuth())
    } catch (cause) {
      setError(friendlyAuthError(cause))
    }
    setUser(null)
  }, [])

  return { user, loading, error, signInGoogle, signInGuest, signOut }
}

function friendlyAuthError(cause: unknown): string | null {
  const code = (cause as { code?: string } | null)?.code ?? ''
  if (!code) return null
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return 'Sign-in was cancelled.'
  if (code.includes('network')) return 'You appear to be offline. Try again when connected.'
  if (code.includes('unauthorized-domain')) {
    return 'This address is not authorised for Google sign-in yet. Add it in Firebase Console → Authentication → Settings → Authorised domains, then reload.'
  }
  if (code.includes('operation-not-allowed')) return 'Google sign-in is not enabled for this project.'
  if (code.includes('account-exists-with-different-credential')) {
    return 'This email already uses a different sign-in method.'
  }
  return 'Sign-in did not complete. Please try again.'
}

/** Last-resort text for causes that carry no Firebase error code. */
function readableCause(cause: unknown): string {
  const message = (cause as { message?: string } | null)?.message?.trim()
  if (message) return `Google sign-in failed: ${message}`
  return 'Google sign-in failed for an unknown reason. Please try again.'
}

/** Rejects with `tag` if the promise has not settled within `ms`. */
function withTimeout<T>(promise: Promise<T>, ms: number, tag: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(tag)), ms)),
  ])
}
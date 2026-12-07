import { useEffect, useState, type ReactNode } from 'react'
import Onboarding from '../pages/Onboarding'
import { applyManifest, applyNeutralTheme, applyTheme, ensureProfile, useProfile } from '../lib/profile'

/** Loads the business profile, applies its colours, and shows setup the first time. */
export function ProfileGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    ensureProfile().finally(() => setReady(true))
  }, [])
  const profile = useProfile()
  useEffect(() => {
    if (profile) {
      applyTheme(profile)
      applyManifest(profile)
    } else if (profile === null) applyNeutralTheme()
  }, [profile])
  if (!ready || profile === undefined) return null
  if (profile === null) return <Onboarding />
  return <>{children}</>
}

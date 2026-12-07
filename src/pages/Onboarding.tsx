import { useState } from 'react'
import { LogoSetup } from '../components/LogoSetup'
import { saveDefaultAddOns, saveProfile } from '../lib/profile'
import { genericScopeText } from '../lib/genericScope'
import { saveCompany, saveStandardScope } from '../lib/settings'
import { applySetupFile, parseSetupFile } from '../lib/setupFile'

/** Shown once on a device that has not been set up yet. */
export default function Onboarding() {
  const [err, setErr] = useState('')
  return (
    <div className="app-frame">
      <main className="flex flex-1 flex-col">
        <LogoSetup
          finish="full"
          allowSetupFile
          onSetupFile={async (f) => {
            const r = parseSetupFile(await f.text())
            if (!r.ok) return setErr(r.error)
            await applySetupFile(r.file)
          }}
          onDone={async ({ profile, contactName, phone }) => {
            await saveCompany({ name: contactName, phone })
            await saveStandardScope(genericScopeText(profile.businessName, contactName))
            await saveDefaultAddOns([])
            await saveProfile(profile)
          }}
        />
        {err ? <p role="alert" className="px-4 pb-4 text-xs text-danger">{err}</p> : null}
      </main>
    </div>
  )
}

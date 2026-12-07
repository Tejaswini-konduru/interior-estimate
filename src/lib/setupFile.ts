import { getCompany, getStandardScope, saveCompany, saveStandardScope } from './settings'
import { ensureProfile, getDefaultAddOns, saveDefaultAddOns, saveProfile, type DefaultAddOn, type Profile } from './profile'
import { janviLogoDataUrl } from './janviLogo'

const APP = 'estimate-setup'

export interface SetupFile {
  app: typeof APP
  version: 1
  profile: Profile
  company: { name: string; phone: string }
  standardScope: string
  defaultAddOns: DefaultAddOn[]
}


/** Everything that makes the app "yours", as one file to send to another phone. */
export async function buildSetupFile(): Promise<SetupFile> {
  const p = await ensureProfile()
  if (!p) throw new Error('Set up your business first.')
  const profile: Profile = p.source === 'legacy' ? { ...p, source: 'setupfile', logo: await janviLogoDataUrl() } : p
  return {
    app: APP,
    version: 1,
    profile,
    company: await getCompany(),
    standardScope: await getStandardScope(),
    defaultAddOns: (await getDefaultAddOns()) ?? [],
  }
}

export function parseSetupFile(text: string): { ok: true; file: SetupFile } | { ok: false; error: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This is not a setup file.' }
  }
  const o = raw as Partial<SetupFile> | null
  if (!o || o.app !== APP || !o.profile || typeof o.profile.businessName !== 'string' || !o.profile.theme) {
    return { ok: false, error: 'This is not a setup file.' }
  }
  if (typeof o.version === 'number' && o.version > 1) return { ok: false, error: 'This file is from a newer version. Please update the app first.' }
  return {
    ok: true,
    file: {
      app: APP,
      version: 1,
      profile: { ...o.profile, source: 'setupfile' },
      company: { name: String(o.company?.name ?? ''), phone: String(o.company?.phone ?? '') },
      standardScope: typeof o.standardScope === 'string' ? o.standardScope : '',
      defaultAddOns: Array.isArray(o.defaultAddOns) ? o.defaultAddOns : [],
    },
  }
}

/** Replaces this device's business profile and standard text. Saved estimates are never touched. */
export async function applySetupFile(f: SetupFile): Promise<void> {
  await saveProfile(f.profile)
  await saveCompany(f.company)
  if (f.standardScope.trim()) await saveStandardScope(f.standardScope)
  await saveDefaultAddOns(f.defaultAddOns)
}

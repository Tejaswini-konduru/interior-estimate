import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { AddOn } from '../types'
import { buildTheme, type RGB, type Theme } from './color'

/** Who the app belongs to: name, logo and colours. Stored on the device in the settings table. */
export interface Profile {
  version: 1
  /** 'legacy' = the original Janvi Interiors install (uses the built-in logo; nothing is stored for it). */
  source: 'legacy' | 'upload' | 'generated' | 'setupfile'
  businessName: string
  tagline?: string
  /** PNG data URL, absent for legacy */
  logo?: string
  /** width / height of the logo */
  logoAspect: number
  /** Show the logo in a circle (the Janvi logo and circle monograms) */
  logoRound: boolean
  theme: Theme
}

export const LEGACY_THEME: Theme = {
  primary: '#0B0B0B',
  accent: '#E2B33C',
  brand: '#E10600',
  rule: '#E10600',
  onAccent: '#0B0B0B',
  tint: '#F6E7B8',
}

/** The profile of the original Janvi Interiors install. Created only on devices that already used the app. */
export const LEGACY_PROFILE: Profile = {
  version: 1,
  source: 'legacy',
  businessName: 'Janvi Interiors',
  tagline: 'Designing your dream space',
  logoAspect: 1,
  logoRound: true,
  theme: LEGACY_THEME,
}

const KEY = 'profile'
const ADDONS_KEY = 'defaultAddOns'

/** True when this device already used the app before profiles existed. */
export async function isExistingInstall(): Promise<boolean> {
  try {
    if (localStorage.getItem('janvi.persistAsked')) return true
  } catch {
    // ignore
  }
  if ((await db.estimates.count()) > 0) return true
  const rows = await db.settings.toArray()
  return rows.some((r) => r.key === 'company' || r.key === 'standardScope')
}

/** The saved profile. On a device that used the app before, the Janvi profile is created so nothing changes for it. */
export async function ensureProfile(): Promise<Profile | null> {
  const row = await db.settings.get(KEY)
  if (row) return row.value as Profile
  if (await isExistingInstall()) {
    await db.settings.put({ key: KEY, value: LEGACY_PROFILE })
    return LEGACY_PROFILE
  }
  return null
}

export async function saveProfile(p: Profile): Promise<void> {
  await db.settings.put({ key: KEY, value: p })
}

export function useProfile(): Profile | null | undefined {
  // undefined while loading, null when not set up yet
  const r = useLiveQuery(async () => ({ p: ((await db.settings.get(KEY))?.value as Profile | undefined) ?? null }), [])
  return r ? r.p : undefined
}

export type DefaultAddOn = Omit<AddOn, 'id' | 'enabled'>

/** The add-on list new estimates start with, or undefined to use the built-in list (original Janvi install). */
export async function getDefaultAddOns(): Promise<DefaultAddOn[] | undefined> {
  const row = await db.settings.get(ADDONS_KEY)
  return Array.isArray(row?.value) ? (row!.value as DefaultAddOn[]) : undefined
}

export async function saveDefaultAddOns(list: DefaultAddOn[]): Promise<void> {
  await db.settings.put({ key: ADDONS_KEY, value: list })
}

export function profileFromLogo(args: {
  source: Profile['source']
  businessName: string
  tagline?: string
  logo: string
  aspect: number
  round: boolean
  primary: RGB
  accent: RGB
}): Profile {
  return {
    version: 1,
    source: args.source,
    businessName: args.businessName.trim(),
    tagline: args.tagline?.trim() || undefined,
    logo: args.logo,
    logoAspect: args.aspect,
    logoRound: args.round,
    theme: buildTheme(args.primary, args.accent),
  }
}

// ---- applying the theme to the page ----

const setMeta = (name: string, content: string) => {
  let m = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!m) {
    m = document.createElement('meta')
    m.name = name
    document.head.appendChild(m)
  }
  m.content = content
}

export function applyTheme(p: Profile): void {
  const root = document.documentElement.style
  root.setProperty('--c-ink', p.theme.primary)
  root.setProperty('--c-gold', p.theme.accent)
  root.setProperty('--c-brand', p.theme.brand)
  root.setProperty('--c-rule', p.theme.rule)
  root.setProperty('--c-on-gold', p.theme.onAccent)
  if (p.source === 'legacy') {
    // The Janvi install keeps its own title, icon and manifest exactly as before.
    document.title = 'Janvi Interiors Estimate'
    setMeta('apple-mobile-web-app-title', 'Janvi Estimate')
    return
  }
  document.title = `${p.businessName} Estimate`
  setMeta('theme-color', p.theme.primary)
  setMeta('apple-mobile-web-app-title', p.businessName.slice(0, 20))
  if (p.logo) {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')
    if (icon) icon.href = p.logo
    const fav = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (fav) fav.href = p.logo
  }
}

/** Android/Chrome read the install name and icon from the manifest, so swap in one for this business. */
export async function applyManifest(p: Profile): Promise<void> {
  if (p.source === 'legacy' || !p.logo) return
  try {
    const icon = (size: number) => iconDataUrl(p, size)
    const base = location.href.split('#')[0]
    const manifest = {
      name: `${p.businessName} Estimate`,
      short_name: p.businessName.slice(0, 12),
      theme_color: p.theme.primary,
      background_color: p.theme.primary,
      display: 'standalone',
      orientation: 'portrait',
      start_url: base,
      scope: base,
      icons: [
        { src: await icon(192), sizes: '192x192', type: 'image/png' },
        { src: await icon(512), sizes: '512x512', type: 'image/png' },
        { src: await icon(512), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }))
    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'manifest'
      document.head.appendChild(link)
    }
    link.href = url
  } catch {
    // The static manifest stays; the app still installs.
  }
}

async function iconDataUrl(p: Profile, size: number): Promise<string> {
  const img = new Image()
  img.src = p.logo!
  await img.decode()
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, size, size)
  const pad = size * 0.14
  const box = size - pad * 2
  const s = Math.min(box / img.width, box / img.height)
  g.drawImage(img, (size - img.width * s) / 2, (size - img.height * s) / 2, img.width * s, img.height * s)
  return c.toDataURL('image/png')
}

/** Plain colours shown while a new device is being set up (no business colours yet). */
export function applyNeutralTheme(): void {
  const root = document.documentElement.style
  root.setProperty('--c-ink', '#1F2937')
  root.setProperty('--c-gold', '#F59E0B')
  root.setProperty('--c-brand', '#B45309')
  root.setProperty('--c-rule', '#F59E0B')
  root.setProperty('--c-on-gold', '#111111')
}

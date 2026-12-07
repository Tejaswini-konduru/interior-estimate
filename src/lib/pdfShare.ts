import type { Estimate } from '../types'
import logoUrl from '../assets/logo.png'
import { buildBaseName, formatDate } from './format'
import { buildPdf, JANVI_PDF_BRAND, type PdfBrand } from './pdf'
import { hexToRgb } from './color'
import { ensureProfile } from './profile'
import { getCompany } from './settings'

/** Base file name, with the estimate date added when another estimate on this device would get the same name. */
export function uniqueBaseName(e: Pick<Estimate, 'id' | 'customerName' | 'projectName' | 'houseNo' | 'date'>, others: Pick<Estimate, 'id' | 'customerName' | 'projectName' | 'houseNo'>[]): string {
  const base = buildBaseName(e) || 'estimate'
  const clash = others.some((o) => o.id !== e.id && buildBaseName(o) === base)
  return clash ? `${base}_${formatDate(e.date)}` : base
}

async function logoDataUrl(): Promise<string> {
  const blob = await (await fetch(logoUrl)).blob()
  return await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

export async function generatePdf(e: Estimate): Promise<Uint8Array<ArrayBuffer>> {
  const profile = await ensureProfile()
  if (!profile || profile.source === 'legacy' || !profile.logo) return buildPdf(e, await logoDataUrl(), await getCompany(), JANVI_PDF_BRAND)
  const brand: PdfBrand = {
    name: profile.businessName,
    rule: hexToRgb(profile.theme.brand),
    tint: hexToRgb(profile.theme.tint),
    logoAspect: profile.logoAspect,
  }
  return buildPdf(e, profile.logo, await getCompany(), brand)
}

export type SaveResult = 'shared' | 'downloaded' | 'cancelled'

/** Opens the share sheet where the device supports sharing files (iPhone, Android), otherwise downloads. */
export async function saveOrSharePdf(bytes: Uint8Array<ArrayBuffer>, fileName: string): Promise<SaveResult> {
  const file = new File([bytes], fileName, { type: 'application/pdf' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: fileName.replace(/\.pdf$/i, '') })
      return 'shared'
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
      // fall through to a plain download
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}

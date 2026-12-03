import type { Estimate } from '../types'
import { buildBaseName, todayISO } from './format'
import { newId } from './id'
import { inferSetup } from './spaces'

export const FILE_APP = 'janvi-estimate'
export const FILE_VERSION = 1

export function serializeEstimate(e: Estimate, now = new Date()): string {
  return JSON.stringify({ app: FILE_APP, version: FILE_VERSION, exportedAt: now.toISOString(), estimate: e }, null, 2)
}

export function exportFileName(e: Estimate, baseName?: string): string {
  return `${baseName || buildBaseName(e) || 'estimate'}.janvi`
}

export type ParseResult = { ok: true; estimate: Estimate } | { ok: false; error: string }

/** Accepts a .janvi export or a bare estimate JSON. Fills safe defaults for missing optional fields. */
export function parseEstimateFile(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This file is not a valid estimate file.' }
  }
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'This file is not a valid estimate file.' }
  const obj = raw as Record<string, unknown>
  if (obj.app !== undefined && obj.app !== FILE_APP) {
    return { ok: false, error: 'This file was not created by the Janvi Estimate app.' }
  }
  if (typeof obj.version === 'number' && obj.version > FILE_VERSION) {
    return { ok: false, error: 'This file was made by a newer version of the app. Please update the app first.' }
  }
  const e = (obj.estimate ?? obj) as Record<string, unknown>
  if (typeof e.id !== 'string' || typeof e.customerName !== 'string' || !Array.isArray(e.rooms) || !Array.isArray(e.addOns)) {
    return { ok: false, error: 'This file is missing estimate details and cannot be opened.' }
  }
  const now = new Date().toISOString()
  const defaults: Partial<Estimate> = {
    status: 'draft',
    projectName: '',
    houseNo: '',
    date: todayISO(),
    propertyType: 'apartment',
    bedroomCount: 1,
    bathroomCount: 1,
    includeTerms: true,
    currentStep: 1,
    createdAt: now,
    updatedAt: now,
  }
  const merged = { ...defaults, ...(e as Partial<Estimate>) } as Estimate
  // Files from before rooms had keys: work out the setup from the room names.
  const estimate = merged.spaces ? merged : { ...merged, ...inferSetup(merged.rooms, merged.propertyType) }
  return { ok: true, estimate }
}

/** Same estimate, new identity, for "Keep both" on import. */
export function asCopy(e: Estimate): Estimate {
  const now = new Date().toISOString()
  return { ...e, id: newId(), customerName: `${e.customerName} (copy)`, createdAt: now, updatedAt: now }
}

/** Triggers a browser download of the .janvi file. */
export function downloadEstimateFile(e: Estimate, baseName?: string): void {
  const blob = new Blob([serializeEstimate(e)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = exportFileName(e, baseName)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

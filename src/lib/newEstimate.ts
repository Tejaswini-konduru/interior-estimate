import type { Estimate } from '../types'
import { DEFAULT_ADDONS } from '../data/defaultAddOns'
import { newId } from './id'
import { defaultSpaces, desiredRooms, reconcileRooms, setupOf } from './spaces'

export interface DetailsInput {
  customerName: string
  projectName: string
  houseNo: string
  blockOrAddress?: string
  date: string
}

/** A fresh Draft after the details step: apartment defaults, rooms ready, all add-ons off. */
export function createEstimate(d: DetailsInput, scopeText?: string): Estimate {
  const now = new Date().toISOString()
  const base: Estimate = {
    id: newId(),
    status: 'draft',
    customerName: d.customerName.trim(),
    projectName: d.projectName.trim(),
    houseNo: d.houseNo.trim(),
    blockOrAddress: d.blockOrAddress?.trim() || undefined,
    date: d.date,
    propertyType: 'apartment',
    bedroomCount: 1,
    bathroomCount: 1,
    spaces: defaultSpaces('apartment'),
    customSpaces: [],
    rooms: [],
    addOns: DEFAULT_ADDONS.map((a) => ({ ...a, id: newId(), enabled: false })),
    includeTerms: true,
    scopeText,
    currentStep: 2,
    createdAt: now,
    updatedAt: now,
  }
  return { ...base, rooms: reconcileRooms([], desiredRooms(setupOf(base))) }
}

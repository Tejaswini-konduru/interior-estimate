import type { Estimate } from '../types'
import { addOnsFor } from '../data/defaultAddOns'
import { newId } from './id'
import { defaultSpaces, desiredRooms, reconcileRooms, setupOf } from './spaces'

export interface DetailsInput {
  customerName: string
  projectName: string
  houseNo: string
  blockOrAddress?: string
  date: string
  propertyType?: Estimate['propertyType']
}

/** A fresh Draft after the details step: apartment defaults, rooms ready, all add-ons off. */
export function createEstimate(d: DetailsInput, scopeText?: string, addOns?: Omit<Estimate['addOns'][number], 'id' | 'enabled'>[]): Estimate {
  const now = new Date().toISOString()
  const type = d.propertyType ?? 'apartment'
  const commercial = type === 'commercial'
  const base: Estimate = {
    id: newId(),
    status: 'draft',
    customerName: d.customerName.trim(),
    projectName: d.projectName.trim(),
    houseNo: d.houseNo.trim(),
    blockOrAddress: d.blockOrAddress?.trim() || undefined,
    date: d.date,
    propertyType: type,
    bedroomCount: commercial ? 0 : 1,
    cabinCount: commercial ? 3 : undefined,
    bathroomCount: 1,
    spaces: defaultSpaces(type),
    customSpaces: [],
    rooms: [],
    addOns: (addOns ?? addOnsFor(type)).map((a) => ({ ...a, id: newId(), enabled: false })),
    includeTerms: true,
    scopeText,
    currentStep: 2,
    createdAt: now,
    updatedAt: now,
  }
  return { ...base, rooms: reconcileRooms([], desiredRooms(setupOf(base))) }
}

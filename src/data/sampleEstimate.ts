import type { AddOn, Estimate, Room, Unit } from '../types'
import { DEFAULT_ADDONS } from './defaultAddOns'
import { newId } from '../lib/id'
import { inferSetup } from '../lib/spaces'

/**
 * The Suresh Garu B6-103 estimate from the sample PDF (27 units, 12 add-ons).
 * Used for tests and for the "Load sample estimates" button while testing.
 * Totals must be A = 19,37,300, B = 5,86,000, A+B = 25,23,300.
 *
 * Notes on rows where the sample differs from H x W / 144:
 *  - Crockery base 1, Master wardrobe and 4th bedroom wardrobe use a manual sft (as printed in the sample).
 *  - Dressing unit (master) 34,000 does not divide evenly by 23 sft, so it is a fixed price.
 *  - Row 15 prints 69 sft in the sample (typo); 103 x 30 = 21 sft gives the printed price 29,400.
 */
const u = (name: string, p: Partial<Unit>): Unit => ({ id: newId(), name, mode: 'per_sft', qty: 1, ...p })

const perSft = (name: string, h: number, w: number, rate: number, sft?: number): Unit =>
  u(name, { heightIn: h, widthIn: w, rate, ...(sft !== undefined ? { sft, sftOverridden: true } : {}) })
const fixed = (name: string, price: number, extra: Partial<Unit> = {}): Unit =>
  u(name, { mode: 'fixed', fixedPrice: price, ...extra })
const qtyPrice = (name: string, qty: number, price: number): Unit => u(name, { mode: 'qty_price', qty, rate: price })

// key is filled in by inferSetup() when the estimate is built
const room = (name: string, kind: Room['kind'], units: Unit[], done = true): Room => ({
  id: newId(),
  key: '',
  name,
  kind,
  units,
  done,
})

export function buildSampleRooms(): Room[] {
  return [
    room('Living and hall', 'standard', [
      perSft('Hall TV unit', 101, 158, 1800),
      perSft('Hall Partition', 103, 36, 1800),
      fixed('Wall paneling with Veneer', 65000, { qty: 3 }),
      fixed('Dining top Ceiling design', 42000, { heightIn: 48, widthIn: 84 }),
      perSft('Shoes rack', 36, 72, 1600),
    ]),
    room('Kitchen', 'standard', [
      perSft('Kitchen base Unit L Shape', 32, 173, 2300),
      perSft('Kitchen middle', 26, 99, 2300),
      perSft('Kitchen loft U Shape', 24, 300, 2300),
      perSft('Kitchen opposite', 82, 72, 2300),
      fixed('Rolling Shutter (Olive)', 10000),
      qtyPrice('Tandem Baskets (Hettich)', 6, 6000),
      fixed('Pantry Unit (olive)', 26000),
      fixed('Cutlery / Plate holder', 4000, { qty: 3 }),
    ]),
    room('Master bedroom', 'bedroom', [
      perSft('Master Bedroom Wardrobe', 103, 148, 2300, 86),
      fixed('Dressing unit', 34000, { heightIn: 103, widthIn: 32 }),
    ]),
    room('Bedroom 2', 'bedroom', [
      perSft('2nd bedroom wardrobe', 103, 82, 2300),
      perSft('Dressing unit', 103, 30, 1400),
    ]),
    room('Bedroom 3', 'bedroom', [
      perSft('3rd Bedroom wardrobe', 103, 82, 2300),
      perSft('Dressing unit', 103, 30, 1400),
      fixed('3-bedroom Bed back side wall papers', 55000),
    ]),
    room('Bedroom 4', 'bedroom', [
      perSft('4th bedroom Wardrobe / working unit', 103, 72, 2300, 34),
      qtyPrice('4-bedroom door veneer', 4, 16000),
    ]),
    room('Bathrooms (3)', 'bathroom', [
      fixed('Hand wash With Storage Mirror', 14000),
      qtyPrice('3 Bathrooms Glass partitions', 3, 23000),
    ]),
    room('Pooja', 'standard', [perSft('POOJA Unit', 92, 48, 2600)]),
    room('Dining and crockery', 'standard', [
      perSft('Crockery base -1 (fridge unit)', 82, 72, 2000, 23),
      perSft('Crockery Unit 2', 103, 120, 2000),
    ]),
  ]
}

export function buildSampleAddOns(): AddOn[] {
  return DEFAULT_ADDONS.map((a) => ({ ...a, id: newId(), enabled: true }))
}

/** Suresh Garu sample, saved as a Draft that is part-way through (for testing Resume). */
export function buildSampleEstimate(): Estimate {
  const rooms = buildSampleRooms()
  rooms.find((r) => r.name === 'Bedroom 2')!.done = false
  const now = new Date()
  return {
    id: newId(),
    status: 'draft',
    customerName: 'Suresh Garu',
    projectName: 'Aparna Amaravati One',
    houseNo: 'B6-103',
    blockOrAddress: 'Block – 6',
    date: '2026-02-25',
    propertyType: 'apartment',
    ...inferSetup(rooms),
    addOns: buildSampleAddOns(),
    includeTerms: true,
    lastRate: 2300,
    currentStep: 3,
    currentRoomId: rooms.find((r) => r.name === 'Bedroom 2')!.id,
    createdAt: now.toISOString(),
    updatedAt: new Date(now.getTime() - 20 * 60000).toISOString(),
  }
}

/** A small finished estimate, to see the Final badge and an empty-rooms case. */
export function buildSampleFinal(): Estimate {
  const now = new Date()
  const rooms: Room[] = [
    room('Living and hall', 'standard', [perSft('Hall TV unit', 101, 158, 1800)]),
    room('Kitchen', 'standard', [perSft('Kitchen base', 32, 173, 2300), perSft('Kitchen loft', 24, 300, 2300)]),
    room('Master bedroom', 'bedroom', [perSft('Wardrobe', 103, 82, 2300)]),
  ]
  return {
    id: newId(),
    status: 'final',
    customerName: 'Sample Customer',
    projectName: 'Skyline Heights',
    houseNo: 'A-204',
    blockOrAddress: 'Block A',
    date: '2026-11-15',
    propertyType: 'apartment',
    ...inferSetup(rooms),
    addOns: buildSampleAddOns().map((a, i) => ({ ...a, enabled: i < 2 })),
    includeTerms: true,
    currentStep: 5,
    createdAt: new Date(now.getTime() - 18 * 86400000).toISOString(),
    updatedAt: new Date(now.getTime() - 18 * 86400000).toISOString(),
  }
}

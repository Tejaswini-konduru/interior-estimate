import type { AddOn, Estimate, Room, Unit } from '../types'

/** SFT for a per-sft unit: H x W / 144, rounded, unless overridden. */
export function unitSft(u: Unit): number {
  if (u.sftOverridden && u.sft !== undefined) return u.sft
  const h = u.heightIn ?? 0
  const w = u.widthIn ?? 0
  return Math.round((h * w) / 144)
}

export function unitPrice(u: Unit): number {
  switch (u.mode) {
    case 'per_sft':
      return Math.round(unitSft(u) * (u.rate ?? 0) * (u.qty || 1))
    case 'qty_price':
      return Math.round((u.qty || 1) * (u.rate ?? 0))
    case 'fixed':
      return Math.round(u.fixedPrice ?? 0)
  }
}

export function roomTotal(r: Room): number {
  return r.units.reduce((sum, u) => sum + unitPrice(u), 0)
}

export type RoomStatus = 'start' | 'in_progress' | 'done'

export function roomStatus(r: Room): RoomStatus {
  if (r.units.length === 0) return 'start'
  return r.done ? 'done' : 'in_progress'
}

/** Section A: rooms with no units contribute nothing. */
export function sectionA(rooms: Room[]): number {
  return rooms.reduce((sum, r) => sum + roomTotal(r), 0)
}

/** Section B: enabled add-ons only. */
export function sectionB(addOns: AddOn[]): number {
  return addOns.filter((a) => a.enabled).reduce((sum, a) => sum + Math.round(a.amount), 0)
}

export interface Totals {
  a: number
  b: number
  grand: number
  discountAmount: number
  afterDiscount: number
  gstAmount: number
  totalPayable: number
}

export function estimateTotals(
  e: Pick<Estimate, 'rooms' | 'addOns' | 'discount' | 'gstPercent'>,
): Totals {
  const a = sectionA(e.rooms)
  const b = sectionB(e.addOns)
  const grand = a + b
  let discountAmount = 0
  if (e.discount && e.discount.value > 0) {
    discountAmount =
      e.discount.type === 'percent'
        ? Math.round((grand * e.discount.value) / 100)
        : Math.round(e.discount.value)
  }
  const afterDiscount = grand - discountAmount
  const gstAmount = e.gstPercent && e.gstPercent > 0 ? Math.round((afterDiscount * e.gstPercent) / 100) : 0
  return { a, b, grand, discountAmount, afterDiscount, gstAmount, totalPayable: afterDiscount + gstAmount }
}

export function roomsDone(rooms: Room[]): number {
  return rooms.filter((r) => roomStatus(r) === 'done').length
}

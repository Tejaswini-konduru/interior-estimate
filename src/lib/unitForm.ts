import type { PricingMode, Room, Unit } from '../types'
import { newId } from './id'
import { unitPrice, unitSft } from './calc'

/** All fields are strings while typing; converted to a Unit on save. */
export type Measure = 'ft' | 'in'

export interface UnitForm {
  name: string
  mode: PricingMode
  /** What height and width are typed in. */
  measure: Measure
  height: string
  width: string
  rate: string
  qty: string
  fixedPrice: string
  sftManual: boolean
  sft: string
  note: string
}

export function emptyForm(rate?: number, measure: Measure = 'ft'): UnitForm {
  return {
    name: '',
    mode: 'per_sft',
    measure,
    height: '',
    width: '',
    rate: rate ? String(rate) : '',
    qty: '1',
    fixedPrice: '',
    sftManual: false,
    sft: '',
    note: '',
  }
}

/** "2,300" -> 2300, "" -> undefined, "abc" -> undefined */
export function parseNum(s: string): number | undefined {
  const t = s.replace(/[,\s₹]/g, '')
  if (t === '') return undefined
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}

const str = (n: number | undefined) => (n === undefined ? '' : String(n))

const round = (n: number, places: number) => {
  const k = 10 ** places
  return Math.round(n * k) / k
}

/** Size typed in feet or inches -> inches (what is stored and printed). */
export function toInches(value: number | undefined, measure: Measure): number | undefined {
  if (value === undefined) return undefined
  return measure === 'ft' ? round(value * 12, 2) : value
}

/** Inches -> the number to show in the chosen unit. */
export function fromInches(inches: number | undefined, measure: Measure): string {
  if (inches === undefined) return ''
  return measure === 'ft' ? String(round(inches / 12, 4)) : String(inches)
}

/** Switch the unit of a form, converting what is already typed so the size stays the same. */
export function convertMeasure(f: UnitForm, to: Measure): UnitForm {
  if (f.measure === to) return f
  const conv = (s: string) => {
    const n = parseNum(s)
    return n === undefined ? s : fromInches(toInches(n, f.measure), to)
  }
  return { ...f, measure: to, height: conv(f.height), width: conv(f.width) }
}

const MEASURE_KEY = 'janvi.measure'

/** The unit used last on this device (feet the first time). */
export function getLastMeasure(): Measure {
  try {
    return localStorage.getItem(MEASURE_KEY) === 'in' ? 'in' : 'ft'
  } catch {
    return 'ft'
  }
}

export function rememberMeasure(m: Measure): void {
  try {
    localStorage.setItem(MEASURE_KEY, m)
  } catch {
    // storage unavailable: skip silently
  }
}

export function formFromUnit(u: Unit): UnitForm {
  return {
    name: u.name,
    mode: u.mode,
    measure: u.measureUnit ?? 'in',
    height: fromInches(u.heightIn, u.measureUnit ?? 'in'),
    width: fromInches(u.widthIn, u.measureUnit ?? 'in'),
    rate: str(u.rate),
    qty: String(u.qty ?? 1),
    fixedPrice: str(u.fixedPrice),
    sftManual: !!u.sftOverridden,
    sft: str(u.sft),
    note: u.note ?? '',
  }
}

export function formToUnit(f: UnitForm, id: string = newId()): Unit {
  const qty = parseNum(f.qty) ?? 1
  const base: Unit = { id, name: f.name.trim(), mode: f.mode, qty, note: f.note.trim() || undefined }
  const h = toInches(parseNum(f.height), f.measure)
  const w = toInches(parseNum(f.width), f.measure)
  const sized = h !== undefined || w !== undefined ? { measureUnit: f.measure } : {}
  switch (f.mode) {
    case 'per_sft':
      return {
        ...base,
        heightIn: h,
        widthIn: w,
        ...sized,
        rate: parseNum(f.rate),
        ...(f.sftManual ? { sft: parseNum(f.sft), sftOverridden: true } : {}),
      }
    case 'qty_price':
      return { ...base, rate: parseNum(f.rate) }
    case 'fixed':
      return { ...base, heightIn: h, widthIn: w, ...sized, fixedPrice: parseNum(f.fixedPrice) }
  }
}

/** Live numbers shown while the admin types. */
export function formCalc(f: UnitForm): { sft: number; price: number } {
  const u = formToUnit(f, 'preview')
  return { sft: f.mode === 'per_sft' ? unitSft(u) : 0, price: unitPrice(u) }
}

/** null when the form can be saved, otherwise a short message. */
export function validateForm(f: UnitForm): string | null {
  if (!f.name.trim()) return 'Enter a unit name.'
  const qty = parseNum(f.qty)
  if (f.qty.trim() !== '' && (qty === undefined || qty < 1)) return 'Units must be 1 or more.'
  switch (f.mode) {
    case 'per_sft': {
      if (f.sftManual) {
        if (!((parseNum(f.sft) ?? 0) > 0)) return 'Enter the sft.'
      } else if (!((parseNum(f.height) ?? 0) > 0) || !((parseNum(f.width) ?? 0) > 0)) {
        return `Enter height and width in ${f.measure === 'ft' ? 'feet' : 'inches'}.`
      }
      if (!((parseNum(f.rate) ?? 0) > 0)) return 'Enter the rate per sft.'
      return null
    }
    case 'qty_price':
      return (parseNum(f.rate) ?? 0) > 0 ? null : 'Enter the price per unit.'
    case 'fixed':
      return (parseNum(f.fixedPrice) ?? 0) > 0 ? null : 'Enter the price.'
  }
}

export interface UnitSuggestion {
  name: string
  mode: PricingMode
}

const s = (name: string, mode: PricingMode = 'per_sft'): UnitSuggestion => ({ name, mode })

const SUGGESTIONS: Record<string, UnitSuggestion[]> = {
  kitchen: [
    s('Kitchen base'),
    s('Kitchen middle'),
    s('Kitchen loft'),
    s('Kitchen opposite'),
    s('Tandem baskets', 'qty_price'),
    s('Pantry unit', 'fixed'),
    s('Rolling shutter', 'fixed'),
    s('Cutlery or plate holder', 'fixed'),
  ],
  living: [
    s('Hall TV unit'),
    s('Hall partition'),
    s('Wall paneling with veneer', 'fixed'),
    s('Dining top ceiling design', 'fixed'),
    s('Shoes rack'),
  ],
  bedroom: [s('Wardrobe'), s('Dressing unit'), s('Bed', 'fixed'), s('Bed back wall', 'fixed')],
  pooja: [s('Pooja unit')],
  dining: [s('Crockery base'), s('Crockery unit')],
  bathrooms: [s('Hand wash with storage mirror', 'fixed'), s('Glass partition', 'qty_price')],
  reception: [s('Reception desk back wall'), s('Logo wall', 'fixed'), s('Waiting seating wall'), s('False ceiling', 'fixed')],
  md_room: [s('MD room wall panelling'), s('Wardrobe'), s('Back wall unit'), s('Glass partition'), s('A/C units', 'qty_price')],
  conference: [
    s('Conference hall wall partition'),
    s('Glass partition'),
    s('Wall panelling'),
    s('TV / Display wall'),
    s('False ceiling', 'fixed'),
    s('Storage unit'),
    s('A/C units', 'qty_price'),
  ],
  workstations: [s('Workstation partition'), s('Storage unit'), s('Glass rooms', 'qty_price'), s('A/C units', 'qty_price')],
  pantry: [s('Pantry unit', 'fixed'), s('Kitchen base'), s('Kitchen middle'), s('Kitchen loft'), s('Tandem baskets', 'qty_price')],
  store: [s('Storage unit'), s('Rack unit')],
  showroom: [s('Display unit'), s('Wall panelling'), s('Counter', 'fixed'), s('Glass rooms', 'qty_price')],
  cabin: [s('Cabin wall panelling'), s('Storage unit'), s('Partition'), s('Glass partition'), s('A/C units', 'qty_price')],
}

/** Quick-pick unit names for a room. Custom spaces and others have none. */
export function suggestionsFor(room: Pick<Room, 'key' | 'kind'>): UnitSuggestion[] {
  if (room.kind === 'bedroom') return SUGGESTIONS.bedroom
  if (room.key === 'bathrooms') return SUGGESTIONS.bathrooms
  if (room.key.startsWith('cabin-')) return SUGGESTIONS.cabin
  return SUGGESTIONS[room.key] ?? []
}

/** One-line description of how a unit was priced, for lists. */
export function unitSummary(u: Unit): string {
  const size =
    u.heightIn && u.widthIn
      ? u.measureUnit === 'ft'
        ? `${fromInches(u.heightIn, 'ft')} × ${fromInches(u.widthIn, 'ft')} ft`
        : `${u.heightIn} × ${u.widthIn} in`
      : ''
  const qtyTxt = u.qty > 1 ? ` × ${u.qty}` : ''
  const money = (n: number | undefined) => `₹${new Intl.NumberFormat('en-IN').format(n ?? 0)}`
  switch (u.mode) {
    case 'per_sft':
      return `${size ? size + ' · ' : ''}${unitSft(u)} sft × ${money(u.rate)}${qtyTxt}`
    case 'qty_price':
      return `${u.qty} × ${money(u.rate)}`
    case 'fixed':
      return ['Fixed price', size, u.qty > 1 ? `${u.qty} pcs` : ''].filter(Boolean).join(' · ')
  }
}

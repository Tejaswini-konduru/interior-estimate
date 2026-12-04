import { describe, expect, it } from 'vitest'
import { convertMeasure, emptyForm, formCalc, formFromUnit, formToUnit, fromInches, parseNum, suggestionsFor, toInches, unitSummary, validateForm } from './unitForm'
import { unitPrice } from './calc'

const perSft = (h: string, w: string, rate: string) => ({ ...emptyForm(undefined, 'in'), name: 'Wardrobe', height: h, width: w, rate })

describe('number parsing', () => {
  it('accepts commas, spaces and the rupee sign', () => {
    expect(parseNum('2,300')).toBe(2300)
    expect(parseNum(' ₹1,35,700 ')).toBe(135700)
    expect(parseNum('')).toBeUndefined()
    expect(parseNum('abc')).toBeUndefined()
  })
})

describe('live calculation', () => {
  it('103 x 82 at 2300 -> 59 sft, 1,35,700', () => {
    expect(formCalc(perSft('103', '82', '2300'))).toEqual({ sft: 59, price: 135700 })
  })
  it('32 x 173 at 2300 -> 38 sft, 87,400', () => {
    expect(formCalc(perSft('32', '173', '2,300'))).toEqual({ sft: 38, price: 87400 })
  })
  it('units multiplier', () => {
    expect(formCalc({ ...perSft('24', '300', '2300'), qty: '2' }).price).toBe(230000)
  })
  it('manual sft overrides H x W', () => {
    const f = { ...perSft('103', '148', '2300'), sftManual: true, sft: '86' }
    expect(formCalc(f)).toEqual({ sft: 86, price: 197800 })
  })
  it('qty x price: 6 baskets at 6,000', () => {
    expect(formCalc({ ...emptyForm(), name: 'T', mode: 'qty_price', qty: '6', rate: '6000' }).price).toBe(36000)
  })
  it('fixed price', () => {
    expect(formCalc({ ...emptyForm(), name: 'P', mode: 'fixed', fixedPrice: '26000' }).price).toBe(26000)
  })
})

describe('validation', () => {
  it('needs a name', () => expect(validateForm({ ...perSft('1', '1', '1'), name: ' ' })).toBe('Enter a unit name.'))
  it('per sft needs size and rate', () => {
    expect(validateForm(perSft('', '82', '2300'))).toMatch(/height and width/)
    expect(validateForm(perSft('103', '82', ''))).toMatch(/rate/)
    expect(validateForm(perSft('103', '82', '2300'))).toBeNull()
  })
  it('manual sft does not need height and width', () => {
    expect(validateForm({ ...perSft('', '', '2300'), sftManual: true, sft: '86' })).toBeNull()
  })
  it('fixed and qty modes', () => {
    expect(validateForm({ ...emptyForm(), name: 'x', mode: 'fixed' })).toMatch(/price/)
    expect(validateForm({ ...emptyForm(), name: 'x', mode: 'qty_price', rate: '10' })).toBeNull()
  })
  it('units must be 1 or more', () => {
    expect(validateForm({ ...perSft('1', '1', '1'), qty: '0' })).toMatch(/1 or more/)
  })
})

describe('form <-> unit', () => {
  it('last rate pre-fills the rate field only', () => {
    const f = emptyForm(2300)
    expect(f.rate).toBe('2300')
    expect(f.height).toBe('')
  })
  it('round-trips a unit through the form', () => {
    const u = formToUnit({ ...perSft('103', '82', '2300'), note: 'Full height' }, 'id1')
    expect(u).toMatchObject({ id: 'id1', mode: 'per_sft', heightIn: 103, widthIn: 82, rate: 2300, qty: 1, note: 'Full height' })
    expect(unitPrice(formToUnit(formFromUnit(u), 'id1'))).toBe(135700)
  })
  it('summary lines for the list', () => {
    expect(unitSummary(formToUnit(perSft('32', '173', '2300')))).toBe('32 × 173 in · 38 sft × ₹2,300')
    expect(unitSummary(formToUnit({ ...emptyForm(), name: 'T', mode: 'qty_price', qty: '6', rate: '6000' }))).toBe('6 × ₹6,000')
    expect(unitSummary(formToUnit({ ...emptyForm(), name: 'P', mode: 'fixed', fixedPrice: '26000' }))).toBe('Fixed price')
  })
})

describe('suggestions', () => {
  it('kitchen has the 8 sample units', () => expect(suggestionsFor({ key: 'kitchen', kind: 'standard' })).toHaveLength(8))
  it('every bedroom gets wardrobe, dressing, bed, bed back wall', () => {
    expect(suggestionsFor({ key: 'bedroom-3', kind: 'bedroom' }).map((s) => s.name)).toEqual(['Wardrobe', 'Dressing unit', 'Bed', 'Bed back wall'])
  })
  it('custom spaces have none', () => expect(suggestionsFor({ key: 'custom:x', kind: 'custom' })).toEqual([]))
})

describe('feet and inches', () => {
  const ft = (h: string, w: string, rate = '2300') => ({ ...emptyForm(undefined, 'ft'), name: 'Wardrobe', height: h, width: w, rate })
  it('starts in feet by default', () => {
    expect(emptyForm().measure).toBe('ft')
  })
  it('converts feet to inches for storage, decimals allowed', () => {
    expect(toInches(4.5, 'ft')).toBe(54)
    expect(toInches(8.25, 'ft')).toBe(99)
    expect(toInches(8.3, 'ft')).toBe(99.6)
    expect(toInches(54, 'in')).toBe(54)
    expect(fromInches(99, 'ft')).toBe('8.25')
    expect(fromInches(undefined, 'ft')).toBe('')
  })
  it('gives the same sft and price in feet as in inches', () => {
    const a = formToUnit(ft('4.5', '8.25'))
    const b = formToUnit({ ...ft('54', '99'), measure: 'in' })
    expect(a.heightIn).toBe(54)
    expect(a.widthIn).toBe(99)
    expect(a.measureUnit).toBe('ft')
    expect(formCalc(ft('4.5', '8.25')).sft).toBe(37)
    expect(formCalc(ft('4.5', '8.25')).price).toBe(formCalc({ ...ft('54', '99'), measure: 'in' }).price)
    expect(unitPrice(a)).toBe(unitPrice(b))
    expect(unitPrice(a)).toBe(37 * 2300)
  })
  it('switching unit converts what is typed, both ways', () => {
    const inches = convertMeasure(ft('4.5', '8.25'), 'in')
    expect(inches).toMatchObject({ measure: 'in', height: '54', width: '99' })
    expect(convertMeasure(inches, 'ft')).toMatchObject({ measure: 'ft', height: '4.5', width: '8.25' })
  })
  it('reopens a feet unit in feet and an old unit in inches', () => {
    const saved = formToUnit(ft('4.5', '8.25'))
    expect(formFromUnit(saved)).toMatchObject({ measure: 'ft', height: '4.5', width: '8.25' })
    const old = { id: 'x', name: 'Old', mode: 'per_sft' as const, heightIn: 103, widthIn: 82, rate: 2300, qty: 1 }
    expect(formFromUnit(old)).toMatchObject({ measure: 'in', height: '103', width: '82' })
    expect(unitSummary(saved)).toContain('4.5 × 8.25 ft')
    expect(unitSummary(old)).toContain('103 × 82 in')
  })
  it('asks for feet or inches in the error message', () => {
    expect(validateForm({ ...ft('', ''), name: 'x' })).toBe('Enter height and width in feet.')
    expect(validateForm({ ...ft('', ''), name: 'x', measure: 'in' })).toBe('Enter height and width in inches.')
  })
})

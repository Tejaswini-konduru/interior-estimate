import { describe, expect, it } from 'vitest'
import { estimateTotals, roomStatus, roomTotal, sectionA, sectionB, unitPrice, unitSft } from './calc'
import { buildSampleEstimate, buildSampleRooms, buildSampleAddOns } from '../data/sampleEstimate'
import type { Unit } from '../types'

const perSft = (h: number, w: number, rate: number, extra: Partial<Unit> = {}): Unit => ({
  id: 'x',
  name: 'x',
  mode: 'per_sft',
  heightIn: h,
  widthIn: w,
  rate,
  qty: 1,
  ...extra,
})

describe('unit pricing', () => {
  it('32 x 173 -> 38 sft x 2300 = 87,400', () => {
    const u = perSft(32, 173, 2300)
    expect(unitSft(u)).toBe(38)
    expect(unitPrice(u)).toBe(87400)
  })
  it('103 x 82 -> 59 sft x 2300 = 1,35,700', () => {
    const u = perSft(103, 82, 2300)
    expect(unitSft(u)).toBe(59)
    expect(unitPrice(u)).toBe(135700)
  })
  it('103 x 30 -> 21 sft x 1400 = 29,400', () => {
    const u = perSft(103, 30, 1400)
    expect(unitSft(u)).toBe(21)
    expect(unitPrice(u)).toBe(29400)
  })
  it('manual sft override wins over H x W', () => {
    const u = perSft(103, 148, 2300, { sft: 86, sftOverridden: true })
    expect(unitSft(u)).toBe(86)
    expect(unitPrice(u)).toBe(197800)
  })
  it('units multiplier applies to per-sft items', () => {
    expect(unitPrice(perSft(24, 300, 2300, { qty: 2 }))).toBe(230000)
  })
  it('qty x price', () => {
    expect(unitPrice({ id: 'x', name: 'x', mode: 'qty_price', qty: 6, rate: 6000 })).toBe(36000)
  })
  it('fixed price ignores qty', () => {
    expect(unitPrice({ id: 'x', name: 'x', mode: 'fixed', qty: 3, fixedPrice: 65000 })).toBe(65000)
  })
})

describe('Suresh Garu sample estimate', () => {
  const rooms = buildSampleRooms()
  const addOns = buildSampleAddOns()
  it('has 27 units and 12 add-ons', () => {
    expect(rooms.flatMap((r) => r.units)).toHaveLength(27)
    expect(addOns).toHaveLength(12)
  })
  it('kitchen total matches the 8 kitchen units', () => {
    expect(roomTotal(rooms.find((r) => r.name === 'Kitchen')!)).toBe(414100)
  })
  it('A = 19,37,300', () => expect(sectionA(rooms)).toBe(1937300))
  it('B = 5,86,000', () => expect(sectionB(addOns)).toBe(586000))
  it('A+B = 25,23,300', () => {
    expect(estimateTotals({ rooms, addOns }).grand).toBe(2523300)
  })
  it('disabled add-ons are excluded', () => {
    expect(sectionB(addOns.map((a, i) => ({ ...a, enabled: i === 0 })))).toBe(100000)
  })
})

describe('discount and GST', () => {
  const base = { rooms: buildSampleRooms(), addOns: buildSampleAddOns() }
  it('Rs 50,000 discount and 18% GST', () => {
    const t = estimateTotals({ ...base, discount: { type: 'amount', value: 50000 }, gstPercent: 18 })
    expect(t.grand).toBe(2523300)
    expect(t.afterDiscount).toBe(2473300)
    expect(t.gstAmount).toBe(445194)
    expect(t.totalPayable).toBe(2918494)
  })
  it('percent discount', () => {
    const t = estimateTotals({ ...base, discount: { type: 'percent', value: 10 } })
    expect(t.discountAmount).toBe(252330)
    expect(t.totalPayable).toBe(2270970)
  })
  it('no discount or GST leaves the grand total unchanged', () => {
    expect(estimateTotals(base).totalPayable).toBe(2523300)
  })
})

describe('room status and empty rooms', () => {
  it('empty room is "start" and adds nothing to Section A', () => {
    const empty = { id: 'r', key: 'custom:s', name: 'Study', kind: 'custom' as const, units: [] }
    expect(roomStatus(empty)).toBe('start')
    expect(sectionA([empty])).toBe(0)
  })
  it('room with units is in progress until marked done', () => {
    const r = buildSampleRooms()[0]
    expect(roomStatus({ ...r, done: false })).toBe('in_progress')
    expect(roomStatus({ ...r, done: true })).toBe('done')
  })
  it('sample estimate has Bedroom 2 in progress', () => {
    const e = buildSampleEstimate()
    expect(roomStatus(e.rooms.find((r) => r.name === 'Bedroom 2')!)).toBe('in_progress')
  })
})

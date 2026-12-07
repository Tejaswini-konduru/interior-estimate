import { describe, expect, it } from 'vitest'
import { applySetup, desiredRooms, inferSetup, patchForType, reconcileRooms, roomsLost, setupOf } from './spaces'
import { createEstimate } from './newEstimate'
import { buildSampleEstimate } from '../data/sampleEstimate'
import { estimateTotals } from './calc'
import type { Estimate, Unit } from '../types'

const fresh = () =>
  createEstimate({ customerName: 'A', projectName: 'P', houseNo: '1', date: '2026-12-01' })

const unit: Unit = { id: 'u', name: 'Wardrobe', mode: 'fixed', qty: 1, fixedPrice: 1000 }

describe('new estimate defaults', () => {
  it('apartment starts with living, kitchen, master bedroom, bathrooms, pooja, dining', () => {
    expect(fresh().rooms.map((r) => r.name)).toEqual([
      'Living and hall',
      'Kitchen',
      'Master bedroom',
      'Bathrooms (1)',
      'Pooja',
      'Dining and crockery',
    ])
  })
  it('all add-ons are listed but OFF, with sample amounts', () => {
    const e = fresh()
    expect(e.addOns).toHaveLength(12)
    expect(e.addOns.every((a) => !a.enabled)).toBe(true)
    expect(e.addOns.reduce((n, a) => n + a.amount, 0)).toBe(586000)
  })
})

describe('setup changes', () => {
  it('4 bedrooms and 3 bathrooms: Master, Bedroom 2-4 and one grouped Bathrooms (3)', () => {
    const e = applySetup(fresh(), { bedroomCount: 4, bathroomCount: 3 })
    const names = e.rooms.map((r) => r.name)
    expect(names).toContain('Master bedroom')
    expect(names).toContain('Bedroom 4')
    expect(names).toContain('Bathrooms (3)')
    expect(names.filter((n) => n.startsWith('Bathrooms'))).toHaveLength(1)
    expect(e.rooms.filter((r) => r.kind === 'bedroom')).toHaveLength(4)
  })
  it('bedrooms have no small upper limit', () => {
    expect(applySetup(fresh(), { bedroomCount: 9 }).rooms.filter((r) => r.kind === 'bedroom')).toHaveLength(9)
  })
  it('keeps units, order and done flag of rooms that stay', () => {
    let e = applySetup(fresh(), { bedroomCount: 2 })
    e = { ...e, rooms: e.rooms.map((r) => (r.key === 'kitchen' ? { ...r, units: [unit], done: true } : r)).reverse() }
    const order = e.rooms.map((r) => r.key)
    const next = applySetup(e, { bathroomCount: 3 })
    expect(next.rooms.map((r) => r.key).slice(0, order.length)).toEqual(order)
    expect(next.rooms.find((r) => r.key === 'kitchen')).toMatchObject({ done: true, units: [unit] })
    expect(next.rooms.find((r) => r.key === 'bathrooms')!.name).toBe('Bathrooms (3)')
  })
  it('lowering the bedroom count drops the last bedroom and warns only if it has units', () => {
    let e = applySetup(fresh(), { bedroomCount: 3 })
    expect(roomsLost(e, { bedroomCount: 2 })).toHaveLength(0)
    e = { ...e, rooms: e.rooms.map((r) => (r.key === 'bedroom-3' ? { ...r, units: [unit] } : r)) }
    expect(roomsLost(e, { bedroomCount: 2 }).map((r) => r.name)).toEqual(['Bedroom 3'])
    expect(applySetup(e, { bedroomCount: 2 }).rooms.some((r) => r.key === 'bedroom-3')).toBe(false)
  })
  it('new bedrooms slot in after the Master bedroom, not at the end of the list', () => {
    const names = applySetup(fresh(), { bedroomCount: 4, bathroomCount: 3 }).rooms.map((r) => r.name)
    expect(names).toEqual([
      'Living and hall',
      'Kitchen',
      'Master bedroom',
      'Bedroom 2',
      'Bedroom 3',
      'Bedroom 4',
      'Bathrooms (3)',
      'Pooja',
      'Dining and crockery',
    ])
  })
  it('a re-enabled space goes back near its default position even after reordering', () => {
    const e = fresh()
    const off = applySetup(e, { spaces: e.spaces.filter((k) => k !== 'pooja') })
    const on = applySetup(off, { spaces: e.spaces })
    expect(on.rooms.map((r) => r.key)).toEqual(e.rooms.map((r) => r.key))
  })
  it('turning a space off removes its room; on adds it back empty', () => {
    const e = fresh()
    const off = applySetup(e, { spaces: e.spaces.filter((k) => k !== 'pooja') })
    expect(off.rooms.some((r) => r.key === 'pooja')).toBe(false)
    expect(applySetup(off, { spaces: [...off.spaces, 'utility'] }).rooms.some((r) => r.key === 'utility')).toBe(true)
  })
  it('custom spaces become rooms with the Custom kind', () => {
    const e = applySetup(fresh(), { customSpaces: [{ id: 'c1', name: 'Study room' }] })
    expect(e.rooms.at(-1)).toMatchObject({ key: 'custom:c1', name: 'Study room', kind: 'custom' })
  })
  it('villa adds staircase; switching back to apartment removes villa-only rooms', () => {
    let e = applySetup(fresh(), patchForType(fresh(), 'villa'))
    expect(e.rooms.some((r) => r.key === 'staircase')).toBe(true)
    e = applySetup(e, { spaces: [...e.spaces, 'car_porch', 'terrace', 'second_living'] })
    expect(e.rooms.filter((r) => ['car_porch', 'terrace', 'second_living'].includes(r.key))).toHaveLength(3)
    const back = applySetup(e, patchForType(e, 'apartment'))
    expect(back.rooms.some((r) => ['staircase', 'car_porch', 'terrace', 'second_living'].includes(r.key))).toBe(false)
  })
  it('clears currentRoomId when that room disappears', () => {
    let e = applySetup(fresh(), { bedroomCount: 2 })
    e = { ...e, currentRoomId: e.rooms.find((r) => r.key === 'bedroom-2')!.id }
    expect(applySetup(e, { bedroomCount: 1 }).currentRoomId).toBeUndefined()
  })
})

describe('reconcileRooms and desiredRooms', () => {
  it('is stable when nothing changes', () => {
    const e = fresh()
    expect(reconcileRooms(e.rooms, desiredRooms(setupOf(e)))).toEqual(e.rooms)
  })
})

describe('migrating Phase 1 estimates (rooms without keys)', () => {
  it('infers keys, counts and custom spaces from room names', () => {
    const rooms = buildSampleEstimate().rooms.map((r) => ({ ...r, key: '' }))
    rooms.push({ id: 'x', key: '', name: 'Study room', kind: 'custom', units: [] })
    const s = inferSetup(rooms)
    expect(s.bedroomCount).toBe(4)
    expect(s.bathroomCount).toBe(3)
    expect(s.spaces).toEqual(expect.arrayContaining(['living', 'kitchen', 'pooja', 'dining']))
    expect(s.customSpaces.map((c) => c.name)).toEqual(['Study room'])
    expect(s.rooms.find((r) => r.name === 'Bathrooms (3)')!.key).toBe('bathrooms')
    expect(s.rooms.every((r) => r.key)).toBe(true)
  })
  it('sample estimate round-trips through the setup and keeps its totals', () => {
    const e: Estimate = buildSampleEstimate()
    const again = applySetup(e, {})
    expect(estimateTotals(again).grand).toBe(2523300)
    expect(again.rooms).toHaveLength(9)
  })
})

describe('commercial', () => {
  const comm = () => createEstimate({ customerName: 'R', projectName: 'Office interior work', houseNo: 'Office 204', date: '2026-12-01', propertyType: 'commercial' })
  it('starts with office spaces, 3 cabins, 1 washroom group, no bedrooms', () => {
    expect(comm().rooms.map((r) => r.name)).toEqual([
      'Reception / Waiting',
      'MD / Director room',
      'Cabin 1',
      'Cabin 2',
      'Cabin 3',
      'Conference hall',
      'Workstations / Open office',
      'Pantry / Kitchen',
      'Washrooms (1)',
      'Pooja',
    ])
  })
  it('uses the commercial add-on list, all off', () => {
    const e = comm()
    expect(e.addOns.every((a) => !a.enabled)).toBe(true)
    expect(e.addOns.some((a) => /Flooring/.test(a.name))).toBe(true)
  })
  it('switching type swaps the space list and keeps nothing residential', () => {
    const a = fresh()
    const c = applySetup(a, patchForType(a, 'commercial'))
    expect(c.rooms.some((r) => r.kind === 'bedroom')).toBe(false)
    expect(c.rooms.map((r) => r.name)).toContain('Conference hall')
    const back = applySetup(c, patchForType(c, 'apartment'))
    expect(back.rooms.map((r) => r.name)).toContain('Master bedroom')
    expect(back.rooms.map((r) => r.name)).not.toContain('Cabin 1')
  })
  it('cabin count changes rooms; washroom name is imported back', () => {
    const e = applySetup(comm(), { cabinCount: 5 })
    expect(e.rooms.filter((r) => r.key.startsWith('cabin-'))).toHaveLength(5)
    expect(inferSetup([{ id: 'x', key: '', name: 'Washrooms (2)', kind: 'standard', units: [] }]).bathroomCount).toBe(2)
  })
})

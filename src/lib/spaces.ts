import type { CustomSpace, Estimate, Room, RoomKind, Unit } from '../types'
import { newId } from './id'

export type PropertyType = Estimate['propertyType']

export interface SpaceDef {
  key: string
  name: string
  villaOnly?: boolean
  defaultOn: boolean
}

/** Standard spaces that are simple on/off toggles. Bedrooms and bathrooms are counters. */
export const TOGGLE_SPACES: SpaceDef[] = [
  { key: 'living', name: 'Living and hall', defaultOn: true },
  { key: 'kitchen', name: 'Kitchen', defaultOn: true },
  { key: 'pooja', name: 'Pooja', defaultOn: true },
  { key: 'dining', name: 'Dining and crockery', defaultOn: true },
  { key: 'utility', name: 'Utility', defaultOn: false },
  { key: 'balcony', name: 'Balcony', defaultOn: false },
  { key: 'staircase', name: 'Staircase', villaOnly: true, defaultOn: true },
  { key: 'second_living', name: 'Second living', villaOnly: true, defaultOn: false },
  { key: 'terrace', name: 'Terrace and balcony', villaOnly: true, defaultOn: false },
  { key: 'car_porch', name: 'Car porch', villaOnly: true, defaultOn: false },
]

export const QUICK_PICK_SPACES = ['Study room', 'Home theatre', 'Puja room', 'Store room', 'Terrace', 'Gym', 'Servant room']

export const bedroomName = (i: number) => (i === 1 ? 'Master bedroom' : `Bedroom ${i}`)
export const bathroomsName = (n: number) => `Bathrooms (${n})`

export interface SetupState {
  propertyType: PropertyType
  spaces: string[]
  bedroomCount: number
  bathroomCount: number
  customSpaces: CustomSpace[]
}

export interface RoomSpec {
  key: string
  name: string
  kind: RoomKind
}

export function setupOf(e: Estimate): SetupState {
  return {
    propertyType: e.propertyType,
    spaces: e.spaces,
    bedroomCount: e.bedroomCount,
    bathroomCount: e.bathroomCount,
    customSpaces: e.customSpaces,
  }
}

export function defaultSpaces(type: PropertyType): string[] {
  return TOGGLE_SPACES.filter((s) => s.defaultOn && (!s.villaOnly || type === 'villa')).map((s) => s.key)
}

export function availableSpaces(type: PropertyType): SpaceDef[] {
  return TOGGLE_SPACES.filter((s) => !s.villaOnly || type === 'villa')
}

const ROOM_ORDER_AFTER_BATHS = ['pooja', 'dining', 'utility', 'balcony', 'staircase', 'second_living', 'terrace', 'car_porch']

/** The rooms an estimate should have, in default order. */
export function desiredRooms(s: SetupState): RoomSpec[] {
  const on = new Set(s.spaces)
  const out: RoomSpec[] = []
  const add = (key: string) => {
    const d = TOGGLE_SPACES.find((x) => x.key === key)
    if (d && on.has(key) && (!d.villaOnly || s.propertyType === 'villa')) out.push({ key, name: d.name, kind: 'standard' })
  }
  add('living')
  add('kitchen')
  for (let i = 1; i <= s.bedroomCount; i++) out.push({ key: `bedroom-${i}`, name: bedroomName(i), kind: 'bedroom' })
  if (s.bathroomCount > 0) out.push({ key: 'bathrooms', name: bathroomsName(s.bathroomCount), kind: 'bathroom' })
  ROOM_ORDER_AFTER_BATHS.forEach(add)
  for (const c of s.customSpaces) out.push({ key: `custom:${c.id}`, name: c.name, kind: 'custom' })
  return out
}

/**
 * Bring the room list in line with the setup. Existing rooms (and their units, order and done flag)
 * are kept; rooms that are no longer wanted are dropped; new rooms are inserted next to their neighbours.
 */
export function reconcileRooms(existing: Room[], specs: RoomSpec[]): Room[] {
  const byKey = new Map(specs.map((s) => [s.key, s]))
  const kept = existing
    .filter((r) => byKey.has(r.key))
    .map((r) => {
      const s = byKey.get(r.key)!
      return { ...r, name: s.name, kind: s.kind }
    })
  const have = new Set(kept.map((r) => r.key))
  const result: Room[] = kept.slice()
  // New rooms slot in right after the room of the space that precedes them in the default order
  // (so a new Bedroom 2 lands next to the Master bedroom), and at the start if nothing precedes them.
  specs.forEach((s, i) => {
    if (have.has(s.key)) return
    const room: Room = { id: newId(), key: s.key, name: s.name, kind: s.kind, units: [] as Unit[] }
    let at = 0
    for (let j = i - 1; j >= 0; j--) {
      const idx = result.findIndex((r) => r.key === specs[j].key)
      if (idx >= 0) {
        at = idx + 1
        break
      }
    }
    result.splice(at, 0, room)
  })
  return result
}

export function applySetup(e: Estimate, patch: Partial<SetupState>): Estimate {
  const next = { ...e, ...patch }
  const rooms = reconcileRooms(e.rooms, desiredRooms(setupOf(next)))
  const currentRoomId = rooms.some((r) => r.id === next.currentRoomId) ? next.currentRoomId : undefined
  return { ...next, rooms, currentRoomId }
}

/** Rooms that hold units and would be removed by this change (so the admin can be asked first). */
export function roomsLost(e: Estimate, patch: Partial<SetupState>): Room[] {
  const keys = new Set(desiredRooms({ ...setupOf(e), ...patch }).map((r) => r.key))
  return e.rooms.filter((r) => !keys.has(r.key) && r.units.length > 0)
}

/** Setup patch for switching between Apartment and Villa. */
export function patchForType(e: Estimate, type: PropertyType): Partial<SetupState> {
  const villaKeys = TOGGLE_SPACES.filter((s) => s.villaOnly).map((s) => s.key)
  if (type === 'apartment') {
    return { propertyType: type, spaces: e.spaces.filter((k) => !villaKeys.includes(k)) }
  }
  const add = TOGGLE_SPACES.filter((s) => s.villaOnly && s.defaultOn).map((s) => s.key)
  return { propertyType: type, spaces: Array.from(new Set([...e.spaces, ...add])) }
}

/**
 * Work out spaces and room keys from a list of rooms that has none
 * (estimates saved by Phase 1 or imported from older files).
 */
export function inferSetup(
  rooms: Room[],
  propertyType: PropertyType = 'apartment',
): Pick<Estimate, 'rooms' | 'spaces' | 'customSpaces' | 'bedroomCount' | 'bathroomCount'> {
  const spaces: string[] = []
  const customSpaces: CustomSpace[] = []
  let bedroomCount = 0
  let bathroomCount = 0
  const out = rooms.map((r) => {
    const name = r.name.trim()
    const std = TOGGLE_SPACES.find((s) => s.name.toLowerCase() === name.toLowerCase())
    let key = r.key
    let kind: RoomKind = r.kind
    if (std) {
      key = std.key
      kind = 'standard'
      spaces.push(std.key)
    } else if (/^master bedroom$/i.test(name)) {
      key = 'bedroom-1'
      kind = 'bedroom'
      bedroomCount = Math.max(bedroomCount, 1)
    } else if (/^bedroom\s+(\d+)$/i.test(name)) {
      const n = Number(/^bedroom\s+(\d+)$/i.exec(name)![1])
      key = `bedroom-${n}`
      kind = 'bedroom'
      bedroomCount = Math.max(bedroomCount, n)
    } else if (/^bathrooms?\b/i.test(name)) {
      key = 'bathrooms'
      kind = 'bathroom'
      const m = /(\d+)/.exec(name)
      bathroomCount = m ? Number(m[1]) : 1
    } else {
      const id = newId()
      key = `custom:${id}`
      kind = 'custom'
      customSpaces.push({ id, name })
    }
    return { ...r, key, kind }
  })
  void propertyType
  return { rooms: out, spaces, customSpaces, bedroomCount, bathroomCount }
}

// "Save to my space list": custom space names remembered on this device for next time.
const SAVED_KEY = 'janvi.savedSpaces'

export function getSavedSpaces(): string[] {
  try {
    const a = JSON.parse(localStorage.getItem(SAVED_KEY) ?? '[]')
    return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function rememberSpace(name: string): void {
  try {
    const all = getSavedSpaces()
    if (!all.some((n) => n.toLowerCase() === name.toLowerCase())) {
      localStorage.setItem(SAVED_KEY, JSON.stringify([...all, name]))
    }
  } catch {
    // storage unavailable: skip silently
  }
}

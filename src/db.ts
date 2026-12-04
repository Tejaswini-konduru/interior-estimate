import Dexie, { type EntityTable } from 'dexie'
import type { Estimate } from './types'
import { inferSetup } from './lib/spaces'

class JanviDB extends Dexie {
  estimates!: EntityTable<Estimate, 'id'>
  settings!: EntityTable<{ key: string; value: unknown }, 'key'>

  constructor() {
    super('janvi-estimate')
    this.version(1).stores({ estimates: 'id, updatedAt, status' })
    // v2: rooms get keys and estimates get spaces/customSpaces. Upgrade estimates saved by Phase 1.
    this.version(2)
      .stores({ estimates: 'id, updatedAt, status' })
      .upgrade((tx) =>
        tx
          .table('estimates')
          .toCollection()
          .modify((e: Estimate) => {
            if (!e.spaces) Object.assign(e, inferSetup(e.rooms ?? [], e.propertyType))
          }),
      )
    // v3: app-wide settings (standard scope text, contact details).
    this.version(3).stores({ estimates: 'id, updatedAt, status', settings: 'key' })
  }
}

export const db = new JanviDB()

/** Save (insert or replace). Bumps updatedAt unless keepTimestamp is set. */
export async function saveEstimate(e: Estimate, opts: { keepTimestamp?: boolean } = {}): Promise<Estimate> {
  const next = opts.keepTimestamp ? e : { ...e, updatedAt: new Date().toISOString() }
  await db.estimates.put(next)
  return next
}

/**
 * Read-modify-write one estimate inside a transaction, so quick successive edits never overwrite each other.
 * Pass { touch: false } for changes that are not edits (such as remembering the current step).
 */
export async function updateEstimate(
  id: string,
  fn: (e: Estimate) => Estimate,
  opts: { touch?: boolean } = {},
): Promise<void> {
  await db.transaction('rw', db.estimates, async () => {
    const cur = await db.estimates.get(id)
    if (!cur) return
    const next = fn(cur)
    await db.estimates.put(opts.touch === false ? next : { ...next, updatedAt: new Date().toISOString() })
  })
}

export function getEstimate(id: string) {
  return db.estimates.get(id)
}

export function deleteEstimate(id: string) {
  return db.estimates.delete(id)
}

/** Newest first */
export function listEstimates() {
  return db.estimates.orderBy('updatedAt').reverse().toArray()
}

/** Most recently edited Draft, for the Home "Continue where you left off" card. */
export async function latestDraft(): Promise<Estimate | undefined> {
  const all = await listEstimates()
  return all.find((e) => e.status === 'draft')
}

/** Ask the browser to keep our data when storage is under pressure (once per device). */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (localStorage.getItem('janvi.persistAsked')) return
    localStorage.setItem('janvi.persistAsked', '1')
    if (navigator.storage?.persist) await navigator.storage.persist()
  } catch {
    // Not supported or blocked: the app still works, just without the extra protection.
  }
}

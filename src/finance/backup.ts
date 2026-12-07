import { fdb } from './db'
import type { Expense, Payment, Project } from './types'

const APP = 'estimate-finance'

interface BackupFile {
  app: typeof APP
  version: 1
  projects: Project[]
  payments: Payment[]
  expenses: Expense[]
  bills?: { id: string; dataUrl: string }[]
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(b)
  })

export async function buildBackup(withBills: boolean): Promise<BackupFile> {
  const [projects, payments, expenses] = await Promise.all([fdb.projects.toArray(), fdb.payments.toArray(), fdb.expenses.toArray()])
  const file: BackupFile = { app: APP, version: 1, projects, payments, expenses }
  if (withBills) {
    const bills = await fdb.bills.toArray()
    file.bills = await Promise.all(bills.map(async (b) => ({ id: b.id, dataUrl: await blobToDataUrl(b.blob) })))
  } else {
    file.expenses = expenses.map((x) => ({ ...x, billId: undefined }))
  }
  return file
}

export function parseBackup(text: string): { ok: true; file: BackupFile } | { ok: false; error: string } {
  let o: Partial<BackupFile> | null
  try {
    o = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This is not a finance backup file.' }
  }
  if (!o || o.app !== APP || !Array.isArray(o.projects) || !Array.isArray(o.payments) || !Array.isArray(o.expenses)) return { ok: false, error: 'This is not a finance backup file.' }
  if (typeof o.version === 'number' && o.version > 1) return { ok: false, error: 'This file is from a newer version. Please update the app first.' }
  return { ok: true, file: o as BackupFile }
}

/** Adds or replaces records by id. Nothing already on the device is deleted. */
export async function restoreBackup(f: BackupFile): Promise<{ projects: number; payments: number; expenses: number }> {
  const bills = await Promise.all((f.bills ?? []).map(async (b) => ({ id: b.id, blob: await (await fetch(b.dataUrl)).blob() })))
  await fdb.transaction('rw', [fdb.projects, fdb.payments, fdb.expenses, fdb.bills], async () => {
    await fdb.projects.bulkPut(f.projects)
    await fdb.payments.bulkPut(f.payments)
    await fdb.expenses.bulkPut(f.expenses)
    await fdb.bills.bulkPut(bills)
  })
  return { projects: f.projects.length, payments: f.payments.length, expenses: f.expenses.length }
}

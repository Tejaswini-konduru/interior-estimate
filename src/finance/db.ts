import Dexie, { type EntityTable } from 'dexie'
import { estimateTotals } from '../lib/calc'
import { newId } from '../lib/id'
import { todayISO } from '../lib/format'
import { DEFAULT_SCOPE_TEXT } from '../lib/scope'
import type { Estimate } from '../types'
import { parseMilestones } from './calc'
import { DEFAULT_CATEGORIES, type BillRow, type Expense, type Payment, type Project } from './types'

/** A separate database so the estimates database is never changed by the finance module. */
class FinanceDB extends Dexie {
  projects!: EntityTable<Project, 'id'>
  payments!: EntityTable<Payment, 'id'>
  expenses!: EntityTable<Expense, 'id'>
  bills!: EntityTable<BillRow, 'id'>
  settings!: EntityTable<{ key: string; value: unknown }, 'key'>
  constructor() {
    super('estimate-finance')
    this.version(1).stores({
      projects: 'id, estimateId, status, updatedAt',
      payments: 'id, projectId, date',
      expenses: 'id, projectId, date, unpaid',
      bills: 'id',
      settings: 'key',
    })
  }
}

export const fdb = new FinanceDB()

export const touch = <T extends { updatedAt: string }>(p: T): T => ({ ...p, updatedAt: new Date().toISOString() })

/** Creates the project for a finalised estimate (or returns the one that already exists). */
export async function createProjectFromEstimate(e: Estimate, opts: { startDate?: string; gstIncluded?: boolean } = {}): Promise<Project> {
  const existing = await fdb.projects.where('estimateId').equals(e.id).first()
  if (existing) return existing
  const t = estimateTotals(e)
  const gstIncluded = !!opts.gstIncluded
  const contractValue = gstIncluded ? t.totalPayable : t.afterDiscount
  const now = new Date().toISOString()
  const p: Project = {
    id: newId(),
    estimateId: e.id,
    customerName: e.customerName,
    houseNo: e.houseNo,
    projectName: e.projectName,
    contractValue,
    gstIncluded,
    snapshot: { revision: 1, sectionA: t.a, sectionB: t.b, discount: t.discountAmount, gst: t.gstAmount, total: t.totalPayable },
    startDate: opts.startDate || todayISO(),
    status: 'running',
    milestones: parseMilestones(e.scopeText ?? DEFAULT_SCOPE_TEXT, contractValue).map((m) => ({ ...m, id: newId() })),
    createdAt: now,
    updatedAt: now,
  }
  await fdb.projects.put(p)
  return p
}

export async function deleteProject(id: string): Promise<void> {
  const exps = await fdb.expenses.where('projectId').equals(id).toArray()
  await fdb.transaction('rw', [fdb.projects, fdb.payments, fdb.expenses, fdb.bills], async () => {
    await fdb.bills.bulkDelete(exps.map((x) => x.billId).filter((b): b is string => !!b))
    await fdb.expenses.where('projectId').equals(id).delete()
    await fdb.payments.where('projectId').equals(id).delete()
    await fdb.projects.delete(id)
  })
}

export async function updateProject(id: string, fn: (p: Project) => Project): Promise<void> {
  const cur = await fdb.projects.get(id)
  if (cur) await fdb.projects.put(touch(fn(cur)))
}

export async function saveExpense(x: Expense, bill?: Blob | null): Promise<void> {
  const old = await fdb.expenses.get(x.id)
  await fdb.transaction('rw', [fdb.expenses, fdb.bills], async () => {
    if (bill) {
      const billId = x.billId ?? newId()
      await fdb.bills.put({ id: billId, blob: bill })
      x = { ...x, billId }
    } else if (bill === null && old?.billId) {
      await fdb.bills.delete(old.billId)
      x = { ...x, billId: undefined }
    }
    await fdb.expenses.put(x)
  })
}

export async function deleteExpense(id: string): Promise<void> {
  const x = await fdb.expenses.get(id)
  await fdb.transaction('rw', [fdb.expenses, fdb.bills], async () => {
    if (x?.billId) await fdb.bills.delete(x.billId)
    await fdb.expenses.delete(id)
  })
}

export async function getCategories(): Promise<string[]> {
  const r = await fdb.settings.get('categories')
  return Array.isArray(r?.value) ? (r!.value as string[]) : DEFAULT_CATEGORIES
}

export async function addCategory(name: string): Promise<void> {
  const list = await getCategories()
  const n = name.trim()
  if (!n || list.some((c) => c.toLowerCase() === n.toLowerCase())) return
  const i = list.indexOf('Other')
  const next = i >= 0 ? [...list.slice(0, i), n, ...list.slice(i)] : [...list, n]
  await fdb.settings.put({ key: 'categories', value: next })
}

import type { Expense, Milestone, Payment, Project } from './types'

/**
 * Reads the payment stages from the "Mode of Payment" part of a scope text, e.g.
 * "- 25% Advance – At the time of project confirmation." Amounts come from the contract value
 * and always add up to it when the percentages total 100.
 */
export function parseMilestones(scopeText: string, contract: number): Omit<Milestone, 'id'>[] {
  const lines = scopeText.split('\n')
  const start = lines.findIndex((l) => /^##\s*.*payment/i.test(l.trim()))
  if (start < 0) return []
  const out: Omit<Milestone, 'id'>[] = []
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i].trim()
    if (l.startsWith('## ')) break
    const m = /^[-•]\s*(\d+(?:\.\d+)?)\s*%\s*(.*)$/.exec(l)
    if (!m) continue
    const pct = Number(m[1])
    const [head, ...rest] = m[2].split(/\s+[–-]\s+/)
    const label = `${pct}% ${head.replace(/[.\s]+$/, '').trim()}`.trim()
    const note = rest.join(' – ').replace(/\.$/, '').trim() || undefined
    out.push({ label, percent: pct, amount: Math.round((contract * pct) / 100), note })
  }
  const total = out.reduce((s, x) => s + (x.percent ?? 0), 0)
  if (out.length && Math.abs(total - 100) < 0.01) {
    const diff = contract - out.reduce((s, x) => s + x.amount, 0)
    out[out.length - 1].amount += diff
  }
  return out
}

const sum = (xs: { amount: number }[]) => xs.reduce((s, x) => s + x.amount, 0)

export interface ProjectMoney {
  contract: number
  received: number
  balance: number
  spent: number
  /** Spent minus bills not paid yet */
  paidOut: number
  unpaid: number
  cashInHand: number
  /** received − spent */
  profitSoFar: number
  /** contract − spent − still to spend (optional guess) */
  profitOnContract: number
  marginOnContract: number
  expectedFinal: boolean
  byCategory: { category: string; amount: number; share: number }[]
}

export function projectMoney(p: Project, payments: Payment[], expenses: Expense[]): ProjectMoney {
  const received = sum(payments)
  const spent = sum(expenses)
  const unpaid = sum(expenses.filter((x) => x.unpaid))
  const remaining = p.expectedRemainingCost ?? 0
  const profitOnContract = p.contractValue - spent - remaining
  const cats = new Map<string, number>()
  for (const x of expenses) cats.set(x.category, (cats.get(x.category) ?? 0) + x.amount)
  const byCategory = [...cats.entries()]
    .map(([category, amount]) => ({ category, amount, share: spent > 0 ? amount / spent : 0 }))
    .sort((a, b) => b.amount - a.amount)
  return {
    contract: p.contractValue,
    received,
    balance: p.contractValue - received,
    spent,
    paidOut: spent - unpaid,
    unpaid,
    cashInHand: received - (spent - unpaid),
    profitSoFar: received - spent,
    profitOnContract,
    marginOnContract: p.contractValue > 0 ? (profitOnContract / p.contractValue) * 100 : 0,
    expectedFinal: p.expectedRemainingCost !== undefined,
    byCategory,
  }
}

/** Money paid against each milestone */
export function milestonePaid(m: Milestone, payments: Payment[]): number {
  return sum(payments.filter((x) => x.milestoneId === m.id))
}

export type Period = 'month' | '3months' | 'year' | 'all'

export function periodStart(period: Period, now = new Date()): string | null {
  const d = new Date(now)
  if (period === 'all') return null
  if (period === 'month') d.setDate(1)
  else if (period === '3months') {
    d.setDate(1)
    d.setMonth(d.getMonth() - 2)
  } else {
    d.setMonth(0)
    d.setDate(1)
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export interface PeriodReport {
  received: number
  spent: number
  profit: number
  margin: number
  rows: { project: Project; received: number; spent: number; profit: number }[]
}

export function periodReport(projects: Project[], payments: Payment[], expenses: Expense[], period: Period, now = new Date()): PeriodReport {
  const from = periodStart(period, now)
  const inP = (d: string) => !from || d >= from
  const rows = projects.map((project) => {
    const received = sum(payments.filter((x) => x.projectId === project.id && inP(x.date)))
    const spent = sum(expenses.filter((x) => x.projectId === project.id && inP(x.date)))
    return { project, received, spent, profit: received - spent }
  })
  const received = rows.reduce((s, r) => s + r.received, 0)
  const spent = rows.reduce((s, r) => s + r.spent, 0)
  return { received, spent, profit: received - spent, margin: received > 0 ? ((received - spent) / received) * 100 : 0, rows: rows.filter((r) => r.received || r.spent) }
}

const csvCell = (v: string | number | undefined) => {
  const s = v === undefined ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV that opens in Excel: one row per payment or expense */
export function financeCsv(projects: Project[], payments: Payment[], expenses: Expense[]): string {
  const name = new Map(projects.map((p) => [p.id, `${p.customerName} ${p.houseNo}`.trim()]))
  const rows: (string | number | undefined)[][] = [['Type', 'Date', 'Project', 'Amount', 'Category or mode', 'Paid to or label', 'Room', 'Note', 'Unpaid']]
  for (const x of payments) rows.push(['Income', x.date, name.get(x.projectId), x.amount, x.mode, x.label, '', x.note, ''])
  for (const x of expenses) rows.push(['Expense', x.date, name.get(x.projectId), x.amount, x.category, x.paidTo, x.room, x.note, x.unpaid ? 'Yes' : ''])
  rows.sort((a, b) => (a[0] === 'Type' ? -1 : b[0] === 'Type' ? 1 : String(a[1]).localeCompare(String(b[1]))))
  return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
}

export const signedINR = (n: number, f: (n: number) => string) => (n < 0 ? `−${f(-n)}` : `+${f(n)}`)

export const toneOf = (n: number) => (n < 0 ? 'text-danger' : 'text-emerald-700 dark:text-emerald-400')

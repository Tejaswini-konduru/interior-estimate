import { describe, expect, it } from 'vitest'
import { DEFAULT_SCOPE_TEXT } from '../lib/scope'
import { financeCsv, parseMilestones, periodReport, periodStart, projectMoney } from './calc'
import type { Expense, Payment, Project } from './types'

const project = (over: Partial<Project> = {}): Project => ({
  id: 'p1', estimateId: 'e1', customerName: 'Raj', houseNo: 'O-204', projectName: 'Office', contractValue: 2523300, gstIncluded: false,
  snapshot: { revision: 1, sectionA: 0, sectionB: 0, discount: 0, gst: 0, total: 2523300 }, startDate: '2026-12-10', status: 'running', milestones: [],
  createdAt: '', updatedAt: '', ...over,
})
const pay = (amount: number, date = '2026-12-10', over: Partial<Payment> = {}): Payment => ({ id: Math.random().toString(), projectId: 'p1', amount, date, mode: 'upi', ...over })
const exp = (amount: number, category = 'Labour', date = '2026-12-12', over: Partial<Expense> = {}): Expense => ({ id: Math.random().toString(), projectId: 'p1', amount, category, date, ...over })

describe('parseMilestones', () => {
  it('reads the standard payment terms and adds up to the contract', () => {
    const m = parseMilestones(DEFAULT_SCOPE_TEXT, 2523300)
    expect(m.map((x) => x.percent)).toEqual([25, 25, 30, 15, 5])
    expect(m[0].label).toBe('25% Advance')
    expect(m[0].note).toContain('project confirmation')
    expect(m.reduce((s, x) => s + x.amount, 0)).toBe(2523300)
  })
  it('returns nothing for text with no payment lines', () => {
    expect(parseMilestones('## Mode of Payment\n- [xx]% Advance', 100000)).toEqual([])
    expect(parseMilestones('nothing here', 100000)).toEqual([])
  })
  it('odd contract values still sum exactly', () => {
    const m = parseMilestones(DEFAULT_SCOPE_TEXT, 1000001)
    expect(m.reduce((s, x) => s + x.amount, 0)).toBe(1000001)
  })
})

describe('projectMoney', () => {
  it('received, spent, profit and margin', () => {
    const m = projectMoney(project(), [pay(1500000)], [exp(940000)])
    expect(m.received).toBe(1500000)
    expect(m.balance).toBe(1023300)
    expect(m.spent).toBe(940000)
    expect(m.cashInHand).toBe(560000)
    expect(m.profitSoFar).toBe(560000)
    expect(m.profitOnContract).toBe(2523300 - 940000)
    expect(m.expectedFinal).toBe(false)
  })
  it('unpaid bills count as cost but not as cash out', () => {
    const m = projectMoney(project(), [pay(1000000)], [exp(300000), exp(120000, 'Plywood & boards', '2026-12-13', { unpaid: true })])
    expect(m.spent).toBe(420000)
    expect(m.unpaid).toBe(120000)
    expect(m.cashInHand).toBe(1000000 - 300000)
    expect(m.profitSoFar).toBe(580000)
  })
  it('optional remaining cost gives an expected final profit and margin', () => {
    const m = projectMoney(project({ expectedRemainingCost: 960000 }), [], [exp(940000)])
    expect(m.profitOnContract).toBe(2523300 - 940000 - 960000)
    expect(m.expectedFinal).toBe(true)
    expect(m.marginOnContract).toBeCloseTo(((2523300 - 1900000) / 2523300) * 100, 5)
  })
  it('category breakdown is sorted with shares', () => {
    const m = projectMoney(project(), [], [exp(100, 'Labour'), exp(300, 'Hardware'), exp(100, 'Labour')])
    expect(m.byCategory[0]).toMatchObject({ category: 'Hardware', amount: 300 })
    expect(m.byCategory[1].share).toBeCloseTo(0.4)
  })
  it('a loss shows as negative', () => {
    expect(projectMoney(project({ contractValue: 100000 }), [pay(20000)], [exp(50000)]).profitSoFar).toBe(-30000)
  })
})

describe('reports', () => {
  const now = new Date('2026-12-15T10:00:00')
  it('period starts', () => {
    expect(periodStart('month', now)).toBe('2026-12-01')
    expect(periodStart('3months', now)).toBe('2026-10-01')
    expect(periodStart('year', now)).toBe('2026-01-01')
    expect(periodStart('all', now)).toBeNull()
  })
  it('totals only the period', () => {
    const r = periodReport([project()], [pay(100, '2026-12-02'), pay(900, '2026-05-02')], [exp(40, 'Labour', '2026-12-03'), exp(500, 'Labour', '2026-05-03')], 'month', now)
    expect(r.received).toBe(100)
    expect(r.spent).toBe(40)
    expect(r.profit).toBe(60)
    expect(r.margin).toBe(60)
  })
  it('csv quotes commas and has a header', () => {
    const csv = financeCsv([project()], [pay(5, '2026-12-01', { label: 'Extra, work' })], [exp(7)])
    expect(csv.split('\r\n')[0]).toContain('Type,Date,Project,Amount')
    expect(csv).toContain('"Extra, work"')
    expect(csv).toContain('Expense')
  })
})

import { pipelineSummary, stageOf } from './stage'
describe('pipeline', () => {
  it('open value counts sent and negotiating; win rate counts decided only', () => {
    const s = pipelineSummary([
      { stage: 'sent', value: 100 }, { stage: 'negotiating', value: 50 }, { stage: 'draft', value: 999 },
      { stage: 'finalised', value: 10 }, { stage: 'finalised', value: 10 }, { stage: 'lost', value: 10 },
    ])
    expect(s.openValue).toBe(150)
    expect(s.winRate).toBe(67)
    expect(s.counts.finalised).toBe(2)
    expect(pipelineSummary([{ stage: 'draft', value: 1 }]).winRate).toBeNull()
  })
  it('unset stage falls back to draft, or sent for Final estimates', () => {
    expect(stageOf({ status: 'draft' } as never)).toBe('draft')
    expect(stageOf({ status: 'final' } as never)).toBe('sent')
    expect(stageOf({ status: 'final', stage: 'lost' } as never)).toBe('lost')
  })
})

import { parseBackup } from './backup'
describe('backup file', () => {
  it('rejects other files and accepts its own', () => {
    expect(parseBackup('not json').ok).toBe(false)
    expect(parseBackup('{"app":"other"}').ok).toBe(false)
    expect(parseBackup(JSON.stringify({ app: 'estimate-finance', version: 1, projects: [], payments: [], expenses: [] })).ok).toBe(true)
    expect(parseBackup(JSON.stringify({ app: 'estimate-finance', version: 9, projects: [], payments: [], expenses: [] })).ok).toBe(false)
  })
})

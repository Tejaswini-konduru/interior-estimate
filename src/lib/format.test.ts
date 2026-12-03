import { describe, expect, it } from 'vitest'
import { buildBaseName, formatDate, formatEdited, formatINR, formatNumber, todayISO } from './format'

describe('Indian number grouping', () => {
  it('groups like the sample', () => {
    expect(formatINR(2523300)).toBe('₹25,23,300')
    expect(formatNumber(135700)).toBe('1,35,700')
    expect(formatNumber(8000)).toBe('8,000')
    expect(formatNumber(100000)).toBe('1,00,000')
  })
  it('rounds to whole rupees', () => {
    expect(formatNumber(1234.6)).toBe('1,235')
  })
})

describe('dates', () => {
  it('formats yyyy-mm-dd as dd-mm-yyyy', () => {
    expect(formatDate('2026-12-01')).toBe('01-12-2026')
  })
  it('todayISO is zero-padded', () => {
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
  it('relative edit times', () => {
    const now = new Date(2026, 11, 3, 21, 0, 0)
    expect(formatEdited(new Date(now.getTime() - 20 * 60000).toISOString(), now)).toBe('20 min ago')
    expect(formatEdited(new Date(now.getTime() - 5000).toISOString(), now)).toBe('just now')
    expect(formatEdited(new Date(2026, 10, 28, 10, 0).toISOString(), now)).toBe('28 Nov 2026')
  })
})

describe('PDF / export file name', () => {
  it('builds CustomerName_ProjectName_HouseNo', () => {
    expect(
      buildBaseName({ customerName: 'Suresh Garu', projectName: 'Aparna Amaravati One', houseNo: 'B6-103' }),
    ).toBe('Suresh_Garu_Aparna_Amaravati_One_B6-103')
  })
  it('removes characters that are invalid in file names and keeps the hyphen', () => {
    expect(buildBaseName({ customerName: 'A/B: C', projectName: 'P*Q?', houseNo: '12-A' })).toBe('AB_C_PQ_12-A')
  })
  it('collapses extra spaces and skips empty parts', () => {
    expect(buildBaseName({ customerName: '  Ravi   Kumar ', projectName: '', houseNo: 'V-9' })).toBe('Ravi_Kumar_V-9')
  })
})

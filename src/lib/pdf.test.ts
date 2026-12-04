import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildSampleEstimate } from '../data/sampleEstimate'
import { buildPdf } from './pdf'
import { buildPdfModel } from './pdfModel'
import { uniqueBaseName } from './pdfShare'

const logo = 'data:image/png;base64,' + readFileSync('src/assets/logo.png').toString('base64')

describe('pdf model', () => {
  const e = buildSampleEstimate()
  it('numbers 27 units continuously and matches the sample totals', () => {
    const m = buildPdfModel(e)
    expect(m.unitRows).toHaveLength(27)
    expect(m.unitRows[0]).toMatchObject({ sno: '1', desc: expect.stringContaining('Hall TV unit'), height: '101', width: '158', sft: '111', units: '1', price: '1,99,800' })
    expect(m.unitRows.at(-1)?.sno).toBe('27')
    expect(m.unitRows.find((r) => r.desc.startsWith('Kitchen base'))).toMatchObject({ height: '32', width: '173', sft: '38', price: '87,400' })
    expect(m.totalA).toBe('19,37,300/-')
    expect(m.totalB).toBe('5,86,000/-')
    expect(m.grand).toBe('25,23,300/-')
    expect(m.grandLabel).toBe('Grand Total (A+B)')
    expect(m.addOnRows).toHaveLength(12)
    expect(m.addOnRows[0].sno).toBe('1')
    expect(m.extras).toEqual([])
  })
  it('carries the contact name and phone for every page', () => {
    expect(buildPdfModel(e).contact).toEqual({ name: 'Siva Krishna Sunkara', phone: '+91 9154327990' })
  })
  it('prints the estimate\'s own scope text, and omits the pages when it is blank', () => {
    const m = buildPdfModel({ ...e, scopeText: '## 1. Custom\n- Only this' })
    expect(m.scope).toEqual([
      { kind: 'h', text: '1. Custom' },
      { kind: 'b', text: 'Only this' },
    ])
    expect(m.includeTerms).toBe(true)
    expect(buildPdfModel({ ...e, scopeText: '   ' }).includeTerms).toBe(false)
  })
  it('uses the contact details it is given', () => {
    expect(buildPdfModel(e, { name: 'A B', phone: '123' }).contact).toEqual({ name: 'A B', phone: '123' })
  })
  it('adds discount and GST rows only when entered', () => {
    const m = buildPdfModel({ ...e, discount: { type: 'amount', value: 50000 }, gstPercent: 18 })
    expect(m.extras.map((x) => x.label)).toEqual(['Less: Discount', 'Amount after discount', 'GST @ 18%', 'Total payable'])
    expect(m.extras.at(-1)?.value).toBe('29,18,494/-')
  })
  it('leaves out Section B rows when no add-on is on', () => {
    const m = buildPdfModel({ ...e, addOns: e.addOns.map((a) => ({ ...a, enabled: false })) })
    expect(m.addOnRows).toHaveLength(0)
    expect(m.grandLabel).toBe('Grand Total')
    expect(m.grand).toBe('19,37,300/-')
  })
  it('leaves height, width and sft blank for fixed-price rows', () => {
    const m = buildPdfModel(e)
    const fixed = m.unitRows.find((r) => r.desc.startsWith('Hand wash'))!
    expect(fixed.height + fixed.width + fixed.sft).toBe('')
  })
})

describe('pdf file name', () => {
  const e = buildSampleEstimate()
  it('adds the date only when another estimate would clash', () => {
    expect(uniqueBaseName(e, [])).toBe('Suresh_Garu_Aparna_Amaravati_One_B6-103')
    expect(uniqueBaseName(e, [{ ...e, id: 'other' }])).toBe('Suresh_Garu_Aparna_Amaravati_One_B6-103_' + e.date.split('-').reverse().join('-'))
    expect(uniqueBaseName(e, [e])).toBe('Suresh_Garu_Aparna_Amaravati_One_B6-103')
  })
})

describe('pdf render', () => {
  it('produces a multi-page PDF with and without terms', async () => {
    const e = buildSampleEstimate()
    const withTerms = await buildPdf(e, logo)
    const without = await buildPdf({ ...e, includeTerms: false }, logo)
    expect(new TextDecoder().decode(withTerms.slice(0, 5))).toBe('%PDF-')
    expect(withTerms.length).toBeGreaterThan(without.length)
    writeFileSync(process.env.PDF_OUT ?? '/tmp/janvi-test.pdf', withTerms)
    writeFileSync((process.env.PDF_OUT ?? '/tmp/janvi-test.pdf').replace('.pdf', '-noterms.pdf'), without)
  }, 30000)
})

import { describe, expect, it } from 'vitest'
import { asCopy, exportFileName, parseEstimateFile, serializeEstimate } from './estimateFile'
import { buildSampleEstimate } from '../data/sampleEstimate'
import { estimateTotals } from './calc'

describe('.janvi export and import', () => {
  it('round-trips an estimate without losing data', () => {
    const e = buildSampleEstimate()
    const r = parseEstimateFile(serializeEstimate(e))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.estimate).toEqual(e)
      expect(estimateTotals(r.estimate).grand).toBe(2523300)
    }
  })
  it('file name matches the PDF naming rule', () => {
    expect(exportFileName(buildSampleEstimate())).toBe('Suresh_Garu_Aparna_Amaravati_One_B6-103.janvi')
  })
  it('accepts a bare estimate JSON', () => {
    const r = parseEstimateFile(JSON.stringify(buildSampleEstimate()))
    expect(r.ok).toBe(true)
  })
  it('rejects non-JSON, wrong app and incomplete files with a friendly message', () => {
    expect(parseEstimateFile('hello').ok).toBe(false)
    expect(parseEstimateFile(JSON.stringify({ app: 'other', estimate: {} })).ok).toBe(false)
    expect(parseEstimateFile(JSON.stringify({ app: 'janvi-estimate', version: 1, estimate: { id: 'x' } })).ok).toBe(false)
    expect(parseEstimateFile(JSON.stringify({ app: 'janvi-estimate', version: 99, estimate: {} })).ok).toBe(false)
  })
  it('"keep both" gives the copy a new id and a name suffix', () => {
    const e = buildSampleEstimate()
    const c = asCopy(e)
    expect(c.id).not.toBe(e.id)
    expect(c.customerName).toBe('Suresh Garu (copy)')
    expect(c.rooms).toEqual(e.rooms)
  })
})

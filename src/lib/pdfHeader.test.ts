import { describe, expect, it } from 'vitest'
import { headerLines } from './pdfHeader'

const base = { customerName: 'Suresh Garu', houseNo: 'B6-103', projectName: 'Aparna Amaravati One', blockOrAddress: 'Block – 6', propertyType: 'apartment' as const, date: '2026-12-01' }

describe('PDF header block', () => {
  it('apartment', () => {
    expect(headerLines(base)).toEqual({
      customer: 'Customer Name: Suresh Garu B6-103',
      location: 'LOCATION: Block – 6, flat no-B6-103',
      project: 'Aparna Amaravati One',
      date: '01-12-2026',
    })
  })
  it('apartment without a block', () => {
    expect(headerLines({ ...base, blockOrAddress: undefined }).location).toBe('LOCATION: flat no-B6-103')
  })
  it('villa uses the address', () => {
    expect(headerLines({ ...base, propertyType: 'villa', blockOrAddress: '12 Lake Road' }).location).toBe('LOCATION: 12 Lake Road')
  })
})

describe('commercial header', () => {
  it('prints the office number and address without "flat no"', () => {
    expect(headerLines({ ...base, propertyType: 'commercial', houseNo: 'Office 204', blockOrAddress: 'Near Hailand, Amaravati' }).location).toBe('LOCATION: Office 204, Near Hailand, Amaravati')
  })
})

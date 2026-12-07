import type { Estimate } from '../types'
import { formatDate } from './format'

type HeaderSource = Pick<Estimate, 'customerName' | 'houseNo' | 'projectName' | 'blockOrAddress' | 'propertyType' | 'date'>

/** The header block printed at the top of PDF page 1 (also shown as a preview on the details screen). */
export function headerLines(e: HeaderSource) {
  const customer = `Customer Name: ${e.customerName} ${e.houseNo}`.trim()
  const loc =
    e.propertyType === 'villa'
      ? e.blockOrAddress || e.houseNo
      : e.propertyType === 'commercial'
        ? [e.houseNo, e.blockOrAddress].filter(Boolean).join(', ')
        : [e.blockOrAddress, e.houseNo ? `flat no-${e.houseNo}` : ''].filter(Boolean).join(', ')
  return {
    customer,
    location: `LOCATION: ${loc}`.trim(),
    project: e.projectName,
    date: formatDate(e.date),
  }
}

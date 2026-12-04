import type { Estimate } from '../types'
import { unitPrice, unitSft, estimateTotals } from './calc'
import { formatNumber } from './format'
import { CONTACT_NAME, CONTACT_PHONE } from '../data/company'
import { DEFAULT_SCOPE_TEXT, parseScope, type ScopeBlock } from './scope'
import { headerLines } from './pdfHeader'

export interface PdfUnitRow {
  sno: string
  desc: string
  height: string
  width: string
  sft: string
  units: string
  price: string
}

export interface PdfAddOnRow {
  sno: string
  desc: string
  price: string
}

export interface PdfModel {
  header: ReturnType<typeof headerLines>
  /** Printed under the logo on every page. */
  contact: { name: string; phone: string }
  unitRows: PdfUnitRow[]
  totalA: string
  addOnRows: PdfAddOnRow[]
  totalB: string
  /** "Grand Total (A+B)" when there are add-ons, otherwise "Grand Total". */
  grandLabel: string
  grandSno: string
  grand: string
  /** Only present when a discount or GST was entered. */
  extras: { label: string; value: string; strong?: boolean }[]
  includeTerms: boolean
  /** The scope of work and terms, ready to print (empty when the text is blank). */
  scope: ScopeBlock[]
}

const num = (n: number | undefined) => (n && n > 0 ? String(Math.round(n * 100) / 100) : '')
const money = (n: number) => formatNumber(n)
const total = (n: number) => `${formatNumber(n)}/-`

/** Everything the PDF prints, as text, in the order it is printed. Rooms without units are left out. */
export function buildPdfModel(e: Estimate, company: { name: string; phone: string } = { name: CONTACT_NAME, phone: CONTACT_PHONE }): PdfModel {
  const t = estimateTotals(e)
  const scope = parseScope(e.scopeText ?? DEFAULT_SCOPE_TEXT)
  let n = 0
  const unitRows: PdfUnitRow[] = []
  for (const r of e.rooms) {
    for (const u of r.units) {
      n += 1
      const perSft = u.mode === 'per_sft'
      unitRows.push({
        sno: String(n),
        desc: u.note ? `${u.name}\n${u.note}` : u.name,
        height: num(u.heightIn),
        width: num(u.widthIn),
        sft: perSft ? String(unitSft(u)) : '',
        units: u.qty ? String(u.qty) : '',
        price: money(unitPrice(u)),
      })
    }
  }

  const addOnRows = e.addOns
    .filter((a) => a.enabled)
    .map((a, i) => ({
      sno: String(i + 1),
      desc: a.description ? `${a.name} (${a.description})` : a.name,
      price: money(Math.round(a.amount)),
    }))

  const hasB = addOnRows.length > 0
  const extras: PdfModel['extras'] = []
  if (t.discountAmount > 0 || t.gstAmount > 0) {
    if (t.discountAmount > 0) {
      const label = e.discount?.type === 'percent' ? `Less: Discount @ ${e.discount.value}%` : 'Less: Discount'
      extras.push({ label, value: `- ${money(t.discountAmount)}` })
      extras.push({ label: 'Amount after discount', value: money(t.afterDiscount) })
    }
    if (t.gstAmount > 0) extras.push({ label: `GST @ ${e.gstPercent}%`, value: money(t.gstAmount) })
    extras.push({ label: 'Total payable', value: total(t.totalPayable), strong: true })
  }

  return {
    header: headerLines(e),
    contact: company,
    unitRows,
    totalA: total(t.a),
    addOnRows,
    totalB: total(t.b),
    grandLabel: hasB ? 'Grand Total (A+B)' : 'Grand Total',
    grandSno: hasB ? 'A+B' : '',
    grand: total(t.grand),
    extras,
    includeTerms: e.includeTerms && scope.length > 0,
    scope,
  }
}

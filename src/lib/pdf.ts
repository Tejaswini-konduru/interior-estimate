import type { Estimate } from '../types'
import { TERMS_TITLE } from '../data/terms'
import { buildPdfModel } from './pdfModel'

// Page geometry in millimetres (A4 portrait).
const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 12
const HEADER_BOTTOM = 39 // red rule sits here (below the logo and contact lines)
const FOOTER_Y = 288
const CONTENT_BOTTOM = 280

const BLACK: [number, number, number] = [11, 11, 11]
const RED: [number, number, number] = [225, 6, 0]
const GOLD_TINT: [number, number, number] = [246, 231, 184]

export interface PdfBrand {
  name: string
  /** Line under the header */
  rule: [number, number, number]
  /** Light fill for total rows */
  tint: [number, number, number]
  /** logo width / height */
  logoAspect: number
  /** Image format of the logo data URL */
  logoFormat?: 'PNG' | 'JPEG'
}

export const JANVI_PDF_BRAND: PdfBrand = { name: 'Janvi Interiors', rule: RED, tint: GOLD_TINT, logoAspect: 1 }
const GREY_FILL: [number, number, number] = [236, 236, 236]
const GREY_TEXT: [number, number, number] = [110, 110, 110]

/** Builds the estimate PDF (A4) and returns its bytes. `logoDataUrl` is a PNG data URL. */
export async function buildPdf(e: Estimate, logoDataUrl: string, company?: { name: string; phone: string }, brand: PdfBrand = JANVI_PDF_BRAND): Promise<Uint8Array<ArrayBuffer>> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const m = buildPdfModel(e, company)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  doc.setProperties({ title: `${e.customerName} ${e.houseNo} estimate`.trim(), author: brand.name, creator: `${brand.name} Estimate` })

  // ---- Page 1 title and customer block ----
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(...BLACK)
  doc.text('Project estimation', PAGE_W / 2, HEADER_BOTTOM + 9, { align: 'center' })

  let y = HEADER_BOTTOM + 18
  const leftW = PAGE_W - 2 * MARGIN - 32
  doc.setFontSize(11)
  const customer = doc.splitTextToSize(m.header.customer, leftW) as string[]
  doc.text(customer, MARGIN, y)
  y += customer.length * 5.2
  doc.setFont('helvetica', 'normal')
  const loc = doc.splitTextToSize(m.header.location, leftW) as string[]
  doc.text(loc, MARGIN, y)
  doc.text(m.header.date, PAGE_W - MARGIN, y, { align: 'right' })
  y += loc.length * 5.2
  if (m.header.project) {
    doc.setFont('helvetica', 'bold')
    doc.text(doc.splitTextToSize(m.header.project, leftW) as string[], MARGIN, y)
    y += 5.2
  }
  y += 2

  // ---- Table ----
  const cell = (content: string, o: Record<string, unknown> = {}) => {
    const { colSpan, ...styles } = o
    return { content, colSpan, styles }
  }
  const bold = { fontStyle: 'bold' }
  const right = { halign: 'right' }
  const center = { halign: 'center' }

  const body: unknown[][] = []
  for (const r of m.unitRows) {
    body.push([r.sno, r.desc, r.height, r.width, r.sft, r.units, cell(r.price, right)])
  }
  body.push([
    cell('A', { ...bold, ...center }),
    cell('Total amount', { colSpan: 5, ...bold }),
    cell(m.totalA, { ...bold, ...right }),
  ])
  if (m.addOnRows.length) {
    body.push([cell('Additional Works', { colSpan: 7, halign: 'center', fontStyle: 'bold', fillColor: GREY_FILL })])
    for (const a of m.addOnRows) body.push([a.sno, cell(a.desc, { colSpan: 5 }), cell(a.price, right)])
    body.push([
      cell('B', { ...bold, ...center }),
      cell('Total Amount', { colSpan: 5, ...bold }),
      cell(m.totalB, { ...bold, ...right }),
    ])
  }
  body.push([
    cell(m.grandSno, { ...bold, ...center, fillColor: brand.tint }),
    cell(m.grandLabel, { colSpan: 5, ...bold, fillColor: brand.tint }),
    cell(m.grand, { ...bold, ...right, fillColor: brand.tint }),
  ])
  for (const x of m.extras) {
    const fill = x.strong ? { fillColor: brand.tint } : {}
    body.push([
      cell('', fill),
      cell(x.label, { colSpan: 5, fontStyle: x.strong ? 'bold' : 'normal', ...fill }),
      cell(x.value, { halign: 'right', fontStyle: x.strong ? 'bold' : 'normal', ...fill }),
    ])
  }

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN, top: HEADER_BOTTOM + 6, bottom: PAGE_H - CONTENT_BOTTOM },
    head: [['S NO', 'DESCRIPTION', 'HEIGHT\nINCH', 'WIDTH\nINCH', 'SFT', 'UNITS', 'PRICE']],
    body: body as never,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 1.8, lineColor: BLACK, lineWidth: 0.2, textColor: BLACK, valign: 'middle' },
    headStyles: { fillColor: GREY_FILL, textColor: BLACK, fontStyle: 'bold', halign: 'center', fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 18, halign: 'center' },
      3: { cellWidth: 18, halign: 'center' },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 14, halign: 'center' },
      6: { cellWidth: 28, halign: 'right' },
    },
    rowPageBreak: 'avoid',
    showHead: 'everyPage',
  })

  // ---- Scope, notes and payment terms ----
  if (m.includeTerms) {
    doc.addPage()
    let ty = HEADER_BOTTOM + 10
    const textW = PAGE_W - 2 * MARGIN
    const LH = 4.6
    const ensure = (h: number) => {
      if (ty + h > CONTENT_BOTTOM) {
        doc.addPage()
        ty = HEADER_BOTTOM + 10
      }
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text(TERMS_TITLE, PAGE_W / 2, ty, { align: 'center' })
    ty += 9

    for (const b of m.scope) {
      if (b.kind === 'gap') {
        ty += 2.5
      } else if (b.kind === 'h') {
        ensure(LH * 4) // keep a heading with the first lines under it
        ty += 2.5
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(11.5)
        doc.text(doc.splitTextToSize(b.text, textW) as string[], MARGIN, ty)
        ty += LH + 0.6
      } else if (b.kind === 'label') {
        ensure(LH * 2)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        const lines = doc.splitTextToSize(b.text, textW) as string[]
        doc.text(lines, MARGIN, ty)
        ty += lines.length * LH
      } else if (b.kind === 'b') {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(10)
        const lines = doc.splitTextToSize(b.text, textW - 8) as string[]
        ensure(lines.length * LH)
        doc.text('•', MARGIN + 2, ty)
        doc.text(lines, MARGIN + 7, ty)
        ty += lines.length * LH
      } else {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(10)
        const lines = doc.splitTextToSize(b.text, textW) as string[]
        ensure(lines.length * LH)
        doc.text(lines, MARGIN, ty)
        ty += lines.length * LH
      }
    }
  }

  // ---- Logo, red rule and footer on every page ----
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    const lw = Math.min(46, 20 * brand.logoAspect)
    const lh = lw / brand.logoAspect
    doc.addImage(logoDataUrl, 'PNG', MARGIN, 6 + (20 - Math.min(20, lh)) / 2, lw, Math.min(20, lh))
    // Contact lines directly under the logo.
    doc.setFontSize(8.5)
    ;[
      ['Contact:', m.contact.name],
      ['Phone:', m.contact.phone],
    ].forEach(([label, value], i) => {
      const ly = 30.2 + i * 3.9
      doc.setTextColor(...BLACK)
      doc.setFont('helvetica', 'bold')
      doc.text(label, MARGIN, ly)
      doc.setFont('helvetica', 'normal')
      doc.text(value, MARGIN + doc.getTextWidth(label) + 1.8, ly)
    })
    doc.setDrawColor(...brand.rule)
    doc.setLineWidth(0.7)
    doc.line(MARGIN, HEADER_BOTTOM, PAGE_W - MARGIN, HEADER_BOTTOM)
    if (p > 1) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(...GREY_TEXT)
      doc.text(`${m.header.customer}`, PAGE_W - MARGIN, 18, { align: 'right' })
    }
    doc.setDrawColor(190, 190, 190)
    doc.setLineWidth(0.2)
    doc.line(MARGIN, FOOTER_Y - 4.5, PAGE_W - MARGIN, FOOTER_Y - 4.5)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...GREY_TEXT)
    doc.text(brand.name, MARGIN, FOOTER_Y)
    doc.text(`Page ${p} of ${pages}`, PAGE_W - MARGIN, FOOTER_Y, { align: 'right' })
    doc.setTextColor(...BLACK)
  }

  return new Uint8Array(doc.output('arraybuffer'))
}

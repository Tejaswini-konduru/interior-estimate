import { hexToRgb } from '../lib/color'
import { formatINR } from '../lib/format'
import { ensureProfile } from '../lib/profile'
import { bundledJanviLogo } from '../lib/brand'
import { saveOrSharePdf } from '../lib/pdfShare'
import type { PeriodReport } from './calc'

async function toDataUrl(src: string): Promise<string> {
  const blob = await (await fetch(src)).blob()
  return await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

/** One-page money report for a period: totals and profit per project, in the business's colours. */
export async function buildReportPdf(report: PeriodReport, periodLabel: string): Promise<Uint8Array<ArrayBuffer>> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const profile = await ensureProfile()
  const legacy = !profile || profile.source === 'legacy' || !profile.logo
  const name = profile?.businessName ?? 'Report'
  const logo = legacy ? await toDataUrl(bundledJanviLogo) : profile!.logo!
  const aspect = legacy ? 1 : profile!.logoAspect
  const rule: [number, number, number] = legacy ? [225, 6, 0] : hexToRgb(profile!.theme.brand)
  const tint: [number, number, number] = legacy ? [246, 231, 184] : hexToRgb(profile!.theme.tint)
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const lw = Math.min(46, 20 * aspect)
  doc.addImage(logo, 'PNG', 12, 6 + (20 - Math.min(20, lw / aspect)) / 2, lw, Math.min(20, lw / aspect))
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(name, 198, 14, { align: 'right' })
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Money report · ${periodLabel}`, 198, 20, { align: 'right' })
  doc.setDrawColor(...rule)
  doc.setLineWidth(0.6)
  doc.line(12, 30, 198, 30)
  const signed = (n: number) => (n < 0 ? `-${formatINR(-n)}` : formatINR(n))
  autoTable(doc, {
    startY: 36,
    theme: 'grid',
    head: [['Money received', 'Money spent', 'Profit', 'Margin']],
    body: [[formatINR(report.received), formatINR(report.spent), signed(report.profit), `${report.margin.toFixed(1)}%`]],
    styles: { fontSize: 11, halign: 'center', textColor: 20, lineColor: 120, lineWidth: 0.2 },
    headStyles: { fillColor: tint, textColor: 20 },
  })
  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Project', 'Received', 'Spent', 'Profit']],
    body: report.rows.map((r) => [`${r.project.customerName} · ${r.project.houseNo}`, formatINR(r.received), formatINR(r.spent), signed(r.profit)]),
    styles: { fontSize: 10, textColor: 20, lineColor: 120, lineWidth: 0.2 },
    headStyles: { fillColor: tint, textColor: 20 },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
  })
  doc.setFontSize(8)
  doc.setTextColor(110)
  doc.text(name, 12, 288)
  return new Uint8Array(doc.output('arraybuffer'))
}

export async function shareReportPdf(report: PeriodReport, periodLabel: string): Promise<void> {
  const bytes = await buildReportPdf(report, periodLabel)
  await saveOrSharePdf(bytes, `Money_report_${periodLabel.replace(/[^\p{L}\p{N}]+/gu, '_')}.pdf`)
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

/** 2523300 -> "25,23,300" */
export function formatNumber(n: number): string {
  return inr.format(Math.round(n))
}

/** 2523300 -> "₹25,23,300" */
export function formatINR(n: number): string {
  return `₹${formatNumber(n)}`
}

/** "2026-12-01" -> "01-12-2026" */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso
}

export function todayISO(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** "20 min ago", "today 8:42 PM", "yesterday", "28 Nov 2026" */
export function formatEdited(iso: string, now = new Date()): string {
  const t = new Date(iso)
  const diffMin = Math.round((now.getTime() - t.getTime()) / 60000)
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin} min ago`
  const sameDay = t.toDateString() === now.toDateString()
  if (sameDay) {
    return `today ${t.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()}`
  }
  const y = new Date(now)
  y.setDate(now.getDate() - 1)
  if (t.toDateString() === y.toDateString()) return 'yesterday'
  return t.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

/**
 * Base file name for the PDF and the .janvi export:
 * CustomerName_ProjectName_HouseNo, e.g. Suresh_Garu_Aparna_Amaravati_One_B6-103
 */
export function buildBaseName(e: { customerName: string; projectName: string; houseNo: string }): string {
  const clean = (s: string) =>
    s
      .replace(/[/\\:*?"<>|]/g, '')
      .trim()
      .replace(/\s+/g, '_')
  return [e.customerName, e.projectName, e.houseNo].map(clean).filter(Boolean).join('_')
}

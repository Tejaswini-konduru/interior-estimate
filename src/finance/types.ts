export type PayMode = 'cash' | 'upi' | 'bank' | 'cheque' | 'other'

export interface Milestone {
  id: string
  label: string
  /** share of the contract in percent (display only) */
  percent?: number
  amount: number
  note?: string
}

export interface Project {
  id: string
  estimateId: string
  customerName: string
  houseNo: string
  projectName: string
  /** What the customer agreed to pay (rupees) */
  contractValue: number
  /** True when contractValue includes GST */
  gstIncluded: boolean
  /** Numbers from the estimate when it was finalised (Revision 1) */
  snapshot: { revision: number; sectionA: number; sectionB: number; discount: number; gst: number; total: number }
  startDate: string
  status: 'running' | 'completed'
  milestones: Milestone[]
  /** Owner's own guess of money still to be spent (optional) */
  expectedRemainingCost?: number
  createdAt: string
  updatedAt: string
}

export interface Payment {
  id: string
  projectId: string
  /** Milestone it counts towards; missing = other income such as extra work */
  milestoneId?: string
  label?: string
  amount: number
  date: string
  mode: PayMode
  note?: string
}

export interface Expense {
  id: string
  projectId: string
  amount: number
  category: string
  paidTo?: string
  date: string
  room?: string
  note?: string
  billId?: string
  /** Bought on credit and not paid yet */
  unpaid?: boolean
  payBy?: string
  paidOn?: string
}

export interface BillRow {
  id: string
  blob: Blob
}

export const DEFAULT_CATEGORIES = [
  'Plywood & boards',
  'Laminates & veneer',
  'Hardware',
  'Glass',
  'Paint',
  'Electrical',
  'Flooring',
  'Labour',
  'Transport',
  'Site expenses',
  'Other',
]

export const PAY_MODES: { id: PayMode; label: string }[] = [
  { id: 'upi', label: 'UPI' },
  { id: 'bank', label: 'Bank' },
  { id: 'cash', label: 'Cash' },
  { id: 'cheque', label: 'Cheque' },
  { id: 'other', label: 'Other' },
]

export const STAGES = [
  { id: 'draft', label: 'Draft' },
  { id: 'sent', label: 'Sent' },
  { id: 'negotiating', label: 'Negotiating' },
  { id: 'finalised', label: 'Finalised' },
  { id: 'lost', label: 'Lost' },
] as const

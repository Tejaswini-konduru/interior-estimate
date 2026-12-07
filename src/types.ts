export type PricingMode = 'per_sft' | 'fixed' | 'qty_price'

export interface Unit {
  id: string
  name: string
  mode: PricingMode
  /** Sizes are always stored in inches. */
  heightIn?: number
  widthIn?: number
  /** The unit the admin typed the size in, so editing shows the same numbers. Missing means inches. */
  measureUnit?: 'ft' | 'in'
  sft?: number
  sftOverridden?: boolean
  /** per sft (per_sft) or unit price (qty_price) */
  rate?: number
  /** "Units" column. Default 1. Multiplies per_sft and qty_price; display only for fixed. */
  qty: number
  fixedPrice?: number
  note?: string
}

export type RoomKind = 'standard' | 'bedroom' | 'bathroom' | 'custom'

export interface Room {
  id: string
  /** Which space this room belongs to: 'living', 'kitchen', 'bedroom-2', 'bathrooms', 'custom:<id>' ... */
  key: string
  name: string
  kind: RoomKind
  units: Unit[]
  /** Set when the admin taps "Done with this room". */
  done?: boolean
}

export interface CustomSpace {
  id: string
  name: string
}

export interface AddOn {
  id: string
  name: string
  description?: string
  amount: number
  enabled: boolean
  custom?: boolean
}

export interface Estimate {
  id: string
  status: 'draft' | 'final'
  /** Where the customer conversation stands. Missing = not set (shown as the old Draft / Final tag). */
  stage?: 'draft' | 'sent' | 'negotiating' | 'finalised' | 'lost'
  /** Why it was lost (optional) */
  lostReason?: string
  customerName: string
  projectName: string
  houseNo: string
  /** Block or tower for apartments, address for villas */
  blockOrAddress?: string
  /** ISO date yyyy-mm-dd */
  date: string
  propertyType: 'apartment' | 'villa' | 'commercial'
  bedroomCount: number
  /** Cabins (commercial only) */
  cabinCount?: number
  bathroomCount: number
  /** Switched-on standard spaces (living, kitchen, pooja ...). Bedrooms and bathrooms use the counts. */
  spaces: string[]
  customSpaces: CustomSpace[]
  /** Order = room list order = PDF order */
  rooms: Room[]
  addOns: AddOn[]
  discount?: { type: 'amount' | 'percent'; value: number }
  gstPercent?: number
  includeTerms: boolean
  /** This estimate's own scope of work text. Missing means the built-in standard wording. */
  scopeText?: string
  /** Pre-fill for new per-sft units */
  lastRate?: number
  /** 1 to 5 */
  currentStep: number
  currentRoomId?: string
  createdAt: string
  updatedAt: string
}

export const TOTAL_STEPS = 5

import { useLiveQuery } from 'dexie-react-hooks'
import { CONTACT_NAME, CONTACT_PHONE } from '../data/company'
import { db } from '../db'
import { DEFAULT_SCOPE_TEXT } from './scope'
import { genericScopeText } from './genericScope'
import { ensureProfile } from './profile'

export interface Company {
  name: string
  phone: string
}

export const DEFAULT_COMPANY: Company = { name: CONTACT_NAME, phone: CONTACT_PHONE }

const SCOPE_KEY = 'standardScope'
const COMPANY_KEY = 'company'

/** The standard scope text that new estimates start from. */
export async function getStandardScope(): Promise<string> {
  const row = await db.settings.get(SCOPE_KEY)
  return typeof row?.value === 'string' ? row.value : DEFAULT_SCOPE_TEXT
}

export async function saveStandardScope(text: string): Promise<void> {
  await db.settings.put({ key: SCOPE_KEY, value: text })
}

export async function getCompany(): Promise<Company> {
  const row = await db.settings.get(COMPANY_KEY)
  const v = row?.value as Partial<Company> | undefined
  return { name: v?.name ?? DEFAULT_COMPANY.name, phone: v?.phone ?? DEFAULT_COMPANY.phone }
}

export async function saveCompany(c: Company): Promise<void> {
  await db.settings.put({ key: COMPANY_KEY, value: { name: c.name.trim(), phone: c.phone.trim() } })
}

/** Live standard text (undefined while loading). */
export function useStandardScope(): string | undefined {
  return useLiveQuery(() => getStandardScope(), [])
}

export function useCompany(): Company | undefined {
  return useLiveQuery(() => getCompany(), [])
}

/** The wording "Reset" returns to: the original Janvi text on the Janvi install, a neutral template for everyone else. */
export async function getOriginalScope(): Promise<string> {
  const p = await ensureProfile()
  if (!p || p.source === 'legacy') return DEFAULT_SCOPE_TEXT
  return genericScopeText(p.businessName, (await getCompany()).name)
}

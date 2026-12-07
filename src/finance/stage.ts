import type { Estimate } from '../types'
import { STAGES } from './types'

export type Stage = (typeof STAGES)[number]['id']

/** The stage used for filtering. An estimate with no stage set counts as Draft, or Sent if it was marked Final. */
export const stageOf = (e: Estimate): Stage => e.stage ?? (e.status === 'final' ? 'sent' : 'draft')

export const stageLabel = (s: Stage) => STAGES.find((x) => x.id === s)!.label

export const STAGE_TAG: Record<Stage, string> = {
  draft: 'bg-neutral-200 text-neutral-700',
  sent: 'bg-blue-100 text-blue-900',
  negotiating: 'bg-amber-100 text-amber-900',
  finalised: 'bg-emerald-100 text-emerald-900',
  lost: 'bg-red-100 text-red-900',
}

export interface PipelineSummary {
  counts: Record<Stage, number>
  openValue: number
  /** percent of decided estimates that were won, or null when none decided */
  winRate: number | null
}

export function pipelineSummary(list: { stage: Stage; value: number }[]): PipelineSummary {
  const counts: Record<Stage, number> = { draft: 0, sent: 0, negotiating: 0, finalised: 0, lost: 0 }
  let openValue = 0
  for (const x of list) {
    counts[x.stage]++
    if (x.stage === 'sent' || x.stage === 'negotiating') openValue += x.value
  }
  const decided = counts.finalised + counts.lost
  return { counts, openValue, winRate: decided ? Math.round((counts.finalised / decided) * 100) : null }
}

import { TOTAL_STEPS } from '../types'

/** Header note: every change is already saved on the device. */
export function SavedBadge({ step }: { step?: number }) {
  return (
    <span className="whitespace-nowrap">
      ✓ Saved{step ? ` · Step ${step} of ${TOTAL_STEPS}` : ''}
    </span>
  )
}

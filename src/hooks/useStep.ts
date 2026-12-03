import { useEffect } from 'react'
import { updateEstimate } from '../db'
import type { Estimate } from '../types'

/** Remember which step (and room) the admin is on, so Resume returns to the same place. */
export function useStep(e: Estimate, step: number, roomId?: string) {
  const { id, currentStep, currentRoomId } = e
  useEffect(() => {
    if (currentStep === step && currentRoomId === roomId) return
    updateEstimate(id, (cur) => ({ ...cur, currentStep: step, currentRoomId: roomId }), { touch: false })
  }, [id, currentStep, currentRoomId, step, roomId])
}

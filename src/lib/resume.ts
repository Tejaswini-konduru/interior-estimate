import type { Estimate } from '../types'

/** Where Resume and "open" should land: the step (and room) the admin was on. */
export function resumePath(e: Estimate): string {
  const base = `/estimate/${e.id}`
  switch (e.currentStep) {
    case 1:
      return `${base}/details`
    case 2:
      return `${base}/setup`
    case 3:
      return e.currentRoomId && e.rooms.some((r) => r.id === e.currentRoomId)
        ? `${base}/room/${e.currentRoomId}`
        : `${base}/rooms`
    case 4:
      return `${base}/addons`
    default:
      return `${base}/summary`
  }
}

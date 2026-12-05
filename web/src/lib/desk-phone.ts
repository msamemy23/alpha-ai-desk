/** Telnyx can repeat call notifications. Keep one call selected until its terminal event. */
export interface DeskCall {
  id: string
  direction: string
  state: string
  options?: { remoteCallerNumber?: string; callerNumber?: string }
  answer: (params: { audio: boolean; video: boolean; remoteElement: HTMLMediaElement }) => unknown
  hangup: () => unknown
  muteAudio: () => unknown
  unmuteAudio: () => unknown
}
export type DeskState = 'connecting' | 'ready' | 'ringing' | 'calling' | 'active' | 'ended' | 'error'

export function deskNotification(current: string | undefined, call: Pick<DeskCall, 'id' | 'direction' | 'state'>): DeskState | null {
  if (!call.id || (current && current !== call.id)) return null
  if (!current && (call.direction !== 'inbound' || call.state !== 'ringing')) return null
  if (call.direction === 'inbound' && call.state === 'ringing') return 'ringing'
  if (call.state === 'active') return 'active'
  if (['hangup','destroy','done','purge'].includes(call.state)) return 'ended'
  return null
}

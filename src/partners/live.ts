/**
 * How the partner portal and the admin tell each other that something changed.
 * This demonstration has no server: the other tabs of this browser hear about a change through localStorage.
 * To connect a real service (WebSocket, Supabase Realtime), write another Channel and change the last line.
 */
export interface Channel {
  /** Tell the others. False when it could not be delivered. */
  send(data: string): boolean
  /** Hear from the others. */
  listen(heard: (data: string | null) => void): void
}
export const PARTNERS_KEY = 'bhs.partners'
const browserChannel: Channel = {
  send(data) {
    try {
      localStorage.setItem(PARTNERS_KEY, data)
      return true
    } catch {
      return false
    }
  },
  listen(heard) {
    window.addEventListener('storage', (e) => { if (e.key === PARTNERS_KEY || e.key === null) heard(e.key ? e.newValue : null) })
  },
}
export const channel: Channel = browserChannel

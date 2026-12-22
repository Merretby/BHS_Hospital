/** Tells React that the site content has changed (publish, preview, other tab). */
let version = 0
const listeners = new Set<() => void>()
export const contentVersion = () => version
export const subscribeContent = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const contentChanged = () => {
  version++
  listeners.forEach((fn) => fn())
}

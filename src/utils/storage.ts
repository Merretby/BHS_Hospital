export function readJSON<T>(key: string, fallback: T, store: Storage = localStorage): T {
  try {
    const raw = store.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown, store: Storage = localStorage) {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    /* storage may be unavailable (private mode / quota) — the demo keeps working in memory */
  }
}

export const KEYS = {
  lang: 'bhs.lang',
  bookings: 'bhs.demo.bookings',
  favourites: 'bhs.favourites',
  draft: (slug: string) => `bhs.demo.draft.${slug}`,
}

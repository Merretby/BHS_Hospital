import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Booking } from '../types'
import { KEYS, readJSON, writeJSON } from '../utils/storage'

interface Store {
  bookings: Booking[]
  addBooking: (b: Booking) => void
  cancelBooking: (ref: string) => void
  getBooking: (ref: string) => Booking | undefined
  favourites: string[]
  isFavourite: (id: string) => boolean
  toggleFavourite: (id: string) => boolean
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>(() => readJSON<Booking[]>(KEYS.bookings, []))
  const [favourites, setFavourites] = useState<string[]>(() => readJSON<string[]>(KEYS.favourites, []))

  useEffect(() => writeJSON(KEYS.bookings, bookings), [bookings])
  useEffect(() => writeJSON(KEYS.favourites, favourites), [favourites])

  // keep several tabs in sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.bookings) setBookings(readJSON<Booking[]>(KEYS.bookings, []))
      if (e.key === KEYS.favourites) setFavourites(readJSON<string[]>(KEYS.favourites, []))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const addBooking = useCallback((b: Booking) => setBookings((bs) => [b, ...bs]), [])
  const cancelBooking = useCallback(
    (ref: string) =>
      setBookings((bs) => bs.map((b) => (b.reference === ref ? { ...b, status: 'cancelled', cancelledAt: new Date().toISOString() } : b))),
    [],
  )
  const toggleFavourite = useCallback(
    (id: string) => {
      const adding = !favourites.includes(id)
      setFavourites((fs) => (fs.includes(id) ? fs.filter((f) => f !== id) : [...fs, id]))
      return adding
    },
    [favourites],
  )

  const value = useMemo<Store>(
    () => ({
      bookings, addBooking, cancelBooking,
      getBooking: (ref) => bookings.find((b) => b.reference.toUpperCase() === ref.trim().toUpperCase()),
      favourites, isFavourite: (id) => favourites.includes(id), toggleFavourite,
    }),
    [bookings, addBooking, cancelBooking, favourites, toggleFavourite],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

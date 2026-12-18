import type { LocationId } from '../types'

export interface LocationInfo {
  id: LocationId
  image: string
  /** position on the illustrative Brussels map, in % */
  map: { x: number; y: number }
}

export const LOCATIONS: LocationInfo[] = [
  { id: 'city-centre', image: '/images/brussels-grand-place.jpg', map: { x: 44, y: 34 } },
  { id: 'european-quarter', image: '/images/brussels-berlaymont.jpg', map: { x: 66, y: 44 } },
  { id: 'ixelles', image: '/images/u1536376072261-38c75010e6c9.jpg', map: { x: 58, y: 66 } },
  { id: 'louise', image: '/images/u1598928506311-c55ded91a20c.jpg', map: { x: 47, y: 62 } },
  { id: 'sablon', image: '/images/u1617806118233-18e1de247200.jpg', map: { x: 45, y: 48 } },
  { id: 'etterbeek', image: '/images/brussels-cinquantenaire.jpg', map: { x: 76, y: 56 } },
  { id: 'saint-gilles', image: '/images/u1505691938895-1758d7feb511.jpg', map: { x: 34, y: 66 } },
]

export const LOCATION_IDS = LOCATIONS.map((l) => l.id)
export const isLocationId = (v: string): v is LocationId => (LOCATION_IDS as string[]).includes(v)

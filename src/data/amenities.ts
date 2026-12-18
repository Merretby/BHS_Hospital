import {
  Wifi, CookingPot, AirVent, ParkingCircle, WashingMachine, Laptop, Dumbbell, Waves, Fence, ArrowUpDown,
  Utensils, Coffee, Microwave, BedDouble, Moon, Shirt, Wind, Bath, ShowerHead, Sparkles, Tv, Thermometer,
  Monitor, Printer, ShieldCheck, Brush, ConciergeBell, Plane, Luggage, Headset, Baby,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { AmenityId } from '../types'

export const AMENITY_ICONS: Record<AmenityId, LucideIcon> = {
  wifi: Wifi, kitchen: CookingPot, ac: AirVent, parking: ParkingCircle, washer: WashingMachine,
  workspace: Laptop, gym: Dumbbell, pool: Waves, balcony: Fence, elevator: ArrowUpDown,
  dishwasher: Utensils, coffee: Coffee, oven: Microwave, linen: BedDouble, blackout: Moon, iron: Shirt,
  hairdryer: Wind, towels: Sparkles, bathtub: Bath, rainShower: ShowerHead, toiletries: Sparkles,
  smartTv: Tv, heating: Thermometer, desk: Monitor, printer: Printer, secureEntry: ShieldCheck,
  cleaning: Brush, concierge: ConciergeBell, airportTransfer: Plane, luggage: Luggage, support: Headset, crib: Baby,
}

/** Amenities offered as search filters */
export const FILTER_AMENITIES: AmenityId[] = [
  'wifi', 'kitchen', 'ac', 'parking', 'washer', 'workspace', 'gym', 'pool', 'balcony', 'elevator',
]

export type AmenityGroup = 'kitchen' | 'bedroom' | 'bathroom' | 'technology' | 'work' | 'building' | 'services'

export const AMENITY_GROUPS: Record<AmenityGroup, AmenityId[]> = {
  kitchen: ['kitchen', 'dishwasher', 'coffee', 'oven'],
  bedroom: ['linen', 'blackout', 'iron', 'crib'],
  bathroom: ['hairdryer', 'towels', 'bathtub', 'rainShower', 'toiletries'],
  technology: ['wifi', 'smartTv', 'ac', 'heating'],
  work: ['workspace', 'desk', 'printer'],
  building: ['elevator', 'gym', 'pool', 'parking', 'washer', 'balcony', 'secureEntry'],
  services: ['cleaning', 'concierge', 'airportTransfer', 'luggage', 'support'],
}

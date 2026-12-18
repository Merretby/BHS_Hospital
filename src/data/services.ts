import { CalendarDays, FileText, Headset, Home, Plane, SlidersHorizontal } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type ServiceId = 'short' | 'long' | 'transfer' | 'relocation' | 'assistance' | 'tailored'

export const SERVICES: { id: ServiceId; icon: LucideIcon; image: string }[] = [
  { id: 'short', icon: CalendarDays, image: '/images/u1502672260266-1c1ef2d93688.jpg' },
  { id: 'long', icon: Home, image: '/images/u1560185007-cde436f6a4d0.jpg' },
  { id: 'transfer', icon: Plane, image: '/images/brussels-atomium.jpg' },
  { id: 'relocation', icon: FileText, image: '/images/u1556228453-efd6c1ff04f6.jpg' },
  { id: 'assistance', icon: Headset, image: '/images/u1590490360182-c33d57733427.jpg' },
  { id: 'tailored', icon: SlidersHorizontal, image: '/images/u1617806118233-18e1de247200.jpg' },
]

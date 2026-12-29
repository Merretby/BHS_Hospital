import type { LogEntry, User } from './model'
import { ROLE_PERMS } from './model'

/**
 * Demo accounts for the local admin simulation. They protect nothing: everything runs in the browser.
 * Never reuse this password. Replace this file with real authentication before launch.
 */
export const DEMO_PASSWORD = 'bhs-demo-admin'
export const DEMO_USERS: User[] = [
  { id: 'u1', name: 'Nora Admin', email: 'super@example.com', role: 'super', active: true, perms: [...ROLE_PERMS.super] },
  { id: 'u2', name: 'Camille Content', email: 'content@example.com', role: 'content', active: true, perms: [...ROLE_PERMS.content] },
  { id: 'u3', name: 'Paul Property', email: 'property@example.com', role: 'property', active: true, perms: [...ROLE_PERMS.property] },
  { id: 'u4', name: 'Rita Reservations', email: 'reservations@example.com', role: 'reservations', active: true, perms: [...ROLE_PERMS.reservations] },
]
const ago = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString()
const seed = (hours: number, user: string, action: string, module: string, target: string): LogEntry => ({ id: `demo-${hours}`, user, action, module, target, at: ago(hours), demo: true })
/** Invented history, so the log is never empty in a demonstration. */
export const DEMO_LOG = [
  seed(5, 'Rita Reservations', 'Enquiry status changed', 'Enquiries', 'James Sample: Quote sent'),
  seed(20, 'Camille Content', 'Translation edited', 'Translations', 'Homepage, Arabic'),
  seed(27, 'Paul Property', 'Property updated', 'Properties', 'Thon Residence Florence'),
  seed(30, 'Paul Property', 'New image added', 'Media library', 'Florence, living room'),
  seed(49, 'Camille Content', 'Page published', 'Website content', 'About us'),
  seed(75, 'Rita Reservations', 'Enquiry status changed', 'Enquiries', 'Marc Modèle: Confirmed by BHS'),
  seed(98, 'Nora Admin', 'Account updated', 'Users', 'Paul Property'),
]
/** Invented page views. A real site needs an analytics tool, and visitors' consent. */
export const DEMO_VIEWS: Record<string, number> = { 'thon-residence-florence': 412, 'thon-hotel-bristol-stephanie': 356, 'thon-residence-eu': 187, 'stanhope-hotel-brussels': 143, 'thon-residence-parnasse': 121 }

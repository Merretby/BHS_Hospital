import type { Perm, Role } from '../cms/model'
import type { RequestStatus } from '../utils/requests'

export const ROLE_INFO: Record<Role, { name: string; text: string }> = {
  super: { name: 'Super Admin', text: 'Full access, including users and settings' },
  content: { name: 'Content Manager', text: 'Website text, images and translations' },
  property: { name: 'Property Manager', text: 'Properties, categories and facilities' },
  reservations: { name: 'Reservations Manager', text: 'Enquiries and booking statuses' },
}
export const PERM_NAMES: Record<Perm, string> = {
  properties: 'Properties', categories: 'Room & apartment categories', enquiries: 'Enquiries', clients: 'Clients & organisations', partners: 'Accommodation partners', partnerReview: 'Approve partner submissions', media: 'Media library', content: 'Website content', translations: 'Translations',
  publish: 'Publish to the public website', users: 'Users & permissions', activity: 'Activity log', settings: 'Website settings',
}
export const STATUS_NAMES: Record<RequestStatus, string> = { new: 'Enquiry submitted', review: 'Under review', prepared: 'Quote prepared', quote: 'Quote sent', accepted: 'Accepted by the client', confirmed: 'Confirmed by BHS', cancelled: 'Cancelled' }

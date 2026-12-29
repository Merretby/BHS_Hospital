/** Texts of the pages rewritten in December 2026. Older versions of them saved in a browser by the admin are dropped (cms/store.ts). */
const REWRITTEN = `meta.home meta.accommodation.description meta.who.description meta.services.description meta.about.description meta.contact.title
common.requestQuote common.representativeNote wa.guest wa.extend wa.issue dates.unsure search.note home.lead home.apartments.text home.hotels.text home.howLead home.steps home.whyTitle home.why home.stayTitle home.stayText home.stayIssue
acc.hotelIntro acc.datesKept acc.askText acc.cardText property.residenceLead property.hotelLead property.hotelGroupText property.hotelGroupCta property.areaNote property.panelTitle property.panelText
who.profiles services about.lead about.body about.faq.0 about.faq.2 about.faq.3
contact.lead contact.step2 contact.propertyAny contact.organisation contact.billing contact.transport contact.separateBeds contact.submit contact.terms contact.errors.checkIn contact.errors.checkOut contact.success contact.guestText
footer.text legal.notice.body.0`.split(/\s+/)

export const rewritten = (path: string) => REWRITTEN.some((p) => path === p || path.startsWith(`${p}.`))

# To be validated by BHS

## Content
- [ ] Establishment names, agreements to show them, and all neighbourhoods (taken from public information).
- [ ] Résidence Agenda: neighbourhood and separate key collection address.
- [ ] "More than 250 apartments": published because it is in the approved text. BHS must confirm the figure.
- [ ] Languages spoken by the team. "French, English and Arabic" is published because it is in the approved text.
- [ ] Reply time. The site gives none. Ready to publish once BHS confirms it: « Notre équipe vous répond sous 24 heures ouvrables » / “Our team will reply within 24 business hours”.
- [ ] Title of the fourth profile in English: the text document says "Families and leisure travellers" (used), the brief says "Families & Private Travellers".
- [ ] Fouad El Mheddeb: portrait and biography. The approved text is ready in `src/components/Founder.tsx` and stays off the site until `FOUNDER_APPROVED` is set to true in `src/config/site.ts`.
- [ ] Phone, WhatsApp and email (test them). Office address and opening hours are not in the PDFs and are not shown.
- [ ] Which services are included, optional or subject to confirmation.
- [ ] How BHS wants to receive requests: by email, in the admin, or both. Statuses in the demo: Enquiry submitted, Under review, Quote prepared, Quote sent, Accepted by the client, Confirmed by BHS, Cancelled.
- [ ] Homepage banner: final pictures, their order, and the page each one opens.
- [ ] Admin: who gets an account, with which role.
- [ ] Client profiles: fields, client roles, and what each BHS role may see (Administration, "Gestion des accès").
- [ ] Client accounts: may clients register freely, or must BHS approve each new account? In the demo, a new account is active at once.
- [ ] Client profiles: French terms, and how long client and traveller data is kept.
- [ ] Remove the fictional clients in `src/clients/seed.ts` before real use.
- [ ] French and Arabic texts of the admin interface (`src/admin/texts.fr.ts`, `texts.ar.ts`), reviewed by a native speaker.
- [ ] English and Arabic texts of the client portal (`src/portal/texts.ts`), Arabic reviewed by a native speaker.
- [ ] Company statistics (only "250+" is shown), social media addresses and any promotional block.
- [ ] Steigenberger Icon Wiltcher’s: exact name, and agreement to show it.
- [ ] Legal notice, privacy and cookie texts.
- [ ] Arabic: every text follows the December 2026 revision (`src/i18n/ar.ts`, `src/i18n/details/ar.ts`). It is published, but no native speaker has proofread it yet.
- [ ] Image rights: written permission for the photos of the two Thon properties (credited to Thon Hotels on the site), and for any other establishment.
- [ ] Long signature "Belgium Hospitality & Service" (not used on the site).

## Thon Residence Florence
Facts come from the official page, read on 21 December 2026.
- [ ] Surface area of all four apartment categories. Not shown.
- [ ] How often bed linen is changed. Not shown.
- [ ] Final cleaning fee: does it apply, and how much?
- [ ] Parking: is there any for guests, at what price, and how to book. No longer listed as an amenity.
- [ ] Which apartments have stairs inside, and which are on one level.
- [ ] Distance to the hotel. The official pages give both 100 m and 250 m, so the site gives none.
- [ ] Key collection: which document or name guests must show.
- [ ] Gym access from age 15, and check-in 15:00 / check-out 12:00, for BHS guests.

## Thon Hotel Bristol Stephanie
- [ ] Which of the five categories BHS offers, the Royal Suite in particular, with their capacities and facilities.
- [ ] Surface areas, removed from the site: Classic Double from 25 m², Classic Family from 35 m², Superior from 45 m², Deluxe with Sauna from 45 m², Royal Suite 115 m².
- [ ] Is breakfast included in the BHS rate?
- [ ] Bed choice (one large or two separate) for each category.
- [ ] Step-free rooms: number and conditions.
- [ ] Meeting rooms, group meals and airport transfers: conditions and suppliers.

## Deliberately left out, as the v02 brief asks
"15 years", number of nights, client names, testimonials, and any mention of how BHS works with establishments.

## Accommodation partners

- Commercial model: net rate, commission, margin or other. Nothing is calculated until BHS decides.
- Who pays whom and when, invoicing and taxes on partner rates.
- Documents required, by country and by type of partner. None is compulsory for now.
- Partner agreement: text, duration, termination and signature.
- Terms and privacy notice shown at registration, and how long documents are kept.
- Rights to use the photos that partners supply.
- Who at BHS may approve registrations, prices and availability, and whether a Reservations Manager may.
- What happens to confirmed bookings when a partner is suspended or changes their availability.
- Whether a published partner property is described as a partner's, and how.
- Arabic texts of the partner portal and its admin pages: to be proofread by a native speaker.

## Images
**Verified:** the BHS logo and favicons in `public/brand/`, from bhsagency.com.

**Official:** `public/images/florence/` and `public/images/bristol/`. See `IMAGE-SOURCES.md`.

**Representative:** everything else in `public/images/`.
- Interiors and `brussels-cinquantenaire`: Unsplash stock photographs. None shows an establishment named on the site.
- `brussels-grand-place`, `brussels-berlaymont`: Wikimedia Commons. **Authors and licences must be checked, and credits added, before publication.**
- Galleries combine different interiors. This is stated under each gallery.

# To be validated by BHS

## Content
- [ ] Establishment names, agreements to show them, and all neighbourhoods (taken from public information).
- [ ] Every property detail marked "Pending validation".
- [ ] Résidence Agenda: neighbourhood and separate key collection address.
- [ ] "More than 250 serviced apartments".
- [ ] Fouad El Mheddeb: portrait, biography, spelling in Arabic. The PDF's biography and quotation are not published.
- [ ] Phone, WhatsApp and email (test them). Office address and opening hours are not in the PDFs and are not shown.
- [ ] Which services are included, optional or subject to confirmation.
- [ ] How BHS wants to receive requests: by email, in the admin, or both. Statuses in the demo: New, Under review, Quote sent, Confirmed, Cancelled.
- [ ] Homepage banner: final pictures, their order, and the page each one opens.
- [ ] Admin: who gets an account, with which role.
- [ ] Client profiles: fields, client roles, and what each BHS role may see (Administration, "Gestion des accès").
- [ ] Client accounts: may clients register freely, or must BHS approve each new account? In the demo, a new account is active at once.
- [ ] Client profiles: French terms, and how long client and traveller data is kept.
- [ ] Remove the fictional clients in `src/clients/seed.ts` before real use.
- [ ] French and Arabic texts of the admin interface (`src/admin/texts.fr.ts`, `texts.ar.ts`), reviewed by a native speaker.
- [ ] Company statistics (only "250+" is shown), social media addresses and any promotional block.
- [ ] Steigenberger Icon Wiltcher’s: exact name, and agreement to show it.
- [ ] Legal notice, privacy and cookie texts.
- [ ] French and Arabic translations, reviewed by a native speaker.
- [ ] Permission to use photos of any establishment other than the two Thon properties.
- [ ] Long signature "Belgium Hospitality & Service" (not used on the site).

## Thon Residence Florence
Facts come from the official page, read on 21 December 2026.
- [ ] Surface area of all four apartment categories. Not published, shown as "To be confirmed".
- [ ] How often bed linen is changed. Shown as "To be validated by BHS".
- [ ] Final cleaning fee: does it apply, and how much?
- [ ] Parking: price and how to book.
- [ ] Which apartments have stairs inside, and which are on one level.
- [ ] Distance to the hotel. The official pages give both 100 m and 250 m, so the site gives none.
- [ ] Key collection: which document or name guests must show.
- [ ] Gym access from age 15, and check-in 15:00 / check-out 12:00, for BHS guests.

## Thon Hotel Bristol Stephanie
- [ ] Which of the five categories BHS offers, the Royal Suite in particular.
- [ ] Is breakfast included in the BHS rate?
- [ ] Bed choice (one large or two separate) for each category.
- [ ] Step-free rooms: number and conditions.
- [ ] Meeting rooms, group meals and airport transfers: conditions and suppliers.

## Deliberately left out, as the v02 brief asks
"15 years", support languages, number of nights, client names, testimonials, and any mention of how BHS works with establishments.

## Sample listings
Entries marked "Sample listing" are invented to demonstrate search and filters. Remove them, or replace them with real apartments, in `src/data/properties.ts`.

## Images
**Verified:** the BHS logo and favicons in `public/brand/`, from bhsagency.com.

**Official:** `public/images/florence/` and `public/images/bristol/`. See `IMAGE-SOURCES.md`.

**Representative:** everything else in `public/images/`.
- Interiors and `brussels-cinquantenaire`: Unsplash stock photographs. None shows an establishment named on the site.
- `brussels-grand-place`, `brussels-berlaymont`: Wikimedia Commons. **Authors and licences must be checked, and credits added, before publication.**
- Galleries combine different interiors. This is stated under each gallery.

# BHS Hospitality — frontend prototype

A premium serviced-apartment and corporate-accommodation booking site for Brussels: search,
filters, apartment pages, an instant-booking demo, and My Bookings. Frontend only.

> **Demo data.** Apartments, addresses, prices, ratings, reviews, availability, testimonials and
> bookings are illustrative. Booking a stay saves a *simulated* reservation in the browser
> (`localStorage`). No payment is taken and no apartment is actually reserved.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
npm run lint
```

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · React Router · lucide-react · date-fns · zod.

## Features

- **Languages:** French (default), Arabic (full RTL), English. Your choice is saved in `localStorage`, and `<html lang/dir>` is updated. Search, filters and booking progress are kept when you switch language.
- **Search:** destination autocomplete (Brussels + 7 neighbourhoods), date-range calendar, guest/apartment counters, and a "travelling for work" option that pre-fills corporate details.
- **Results:** filters for price, type, bedrooms, bathrooms, capacity, amenities, location and availability, plus 5 sort orders, a list/map toggle, an empty state, and a mobile filter drawer. Filters are stored in the URL.
- **Apartment page:** gallery and lightbox, grouped amenities, an illustrative map, nearby places, policies, a sticky booking panel with live pricing, favourite and share buttons.
- **Booking (6 steps):** apartment → stay → guest → individual/corporate → demo payment → review with terms, then confirmation with a `BHS-DEMO-XXXX-XXXX` reference, a print option, and saving to My Bookings.
- **My Bookings:** upcoming, past, cancelled and favourites tabs; look up a booking by reference + email; view, print or cancel.
- Corporate, Services, About and Contact pages with validated demo forms.

## Structure

```
src/
  i18n/        en.ts (reference shape), fr.ts, ar.ts — missing keys fail the TS build
  data/        apartments, locations, amenities, services, testimonials (demo data)
  utils/       search/filter logic, pricing, availability, validation (zod), storage
  context/     store (bookings + favourites), toasts
  components/  layout, search, property, filters, booking, forms, ui, common
  pages/       one file per route
public/brand   official BHS logo files (see docs/BRAND.md)
public/images  apartment photos (Unsplash) and Brussels landmarks (Wikimedia Commons)
```

Brand sources and colour checks: [docs/BRAND.md](docs/BRAND.md).

## Before going live

- Replace the demo data with real inventory, prices and policies.
- Confirm opening hours (the only contact detail not published on bhsagency.com).
- Get a vector version of the logo.
- Check photo licences/credits (Wikimedia files: *Grand Place Bruselas 2*, *Brussels - Atomium*, *Berlaymont building*).

# BHS Hospitality: website demo

Frontend-only demo for client review. No backend, no payments, no real availability, and no request is ever sent.
Built from `BHS_Hospitality_Brief_Web.pdf` (v02, 21.12.2026) and `BHS_Hospitality_Draft_01.pdf` (18.12.2026). Where they differ, v02 applies. The two Thon property pages follow `BHS_Hospitality_Fiches_Produits.pdf`.

## Run it

```bash
npm install
npm run dev
```

Then open the address shown (normally http://localhost:5173). For a production build: `npm run build`, then `npm run preview`.
When hosting, send unknown paths to `index.html` (single-page application).

## Pages

Every page exists in `/fr` (default), `/en` and `/ar` (right-to-left).

| Path | Page |
| --- | --- |
| `/en` | Home |
| `/en/accommodation` | Catalogue: tabs, filters, sorting, empty state |
| `/en/accommodation/thon-residence-florence` | Full property page: apartments |
| `/en/accommodation/thon-hotel-bristol-stephanie` | Full property page: hotel |
| `/en/who-we-serve`, `/en/our-services`, `/en/about-us` | Content pages, FAQ |
| `/en/contact` | Two-step enquiry form |
| `/en/privacy-policy`, `/en/cookie-policy`, `/en/legal-notice` | Legal placeholders |

To see the form's error state, open `/en/contact?simulate=failure`: the first submission fails, the answers are kept and a retry works.

## Structure

```
src/
  config/site.ts      Phone, WhatsApp, email: edit here only
  data/properties.ts  Property data. A missing fact is shown as pending, never guessed
  data/details.ts     Full property pages: categories, photos, services, arrival
  data/countries.ts   Dialling codes of all countries, with flags in public/flags (MIT licence)
  i18n/details/       Texts of the full property pages, in three languages
  i18n/               en.ts (reference), fr.ts, ar.ts. A missing translation fails the build
  utils/criteria.ts   Search criteria, URL format, filtering
  utils/enquiry.ts    Enquiry data, prefill, validation
  context/            Enquiry draft, kept in this browser tab only
  components/property/  Sections of the full property page
  components/         Header, Footer, SearchPanel, PropertyCard, Gallery, Faq, ...
  pages/              One file per page
docs/VALIDATION.md    What BHS must confirm before launch
docs/IMAGE-SOURCES.md Origin and permission of the photos
docs/BRAND.md         Logo, colours, typefaces
```

## Give another property a full page

1. Confirm in writing that its photos may be used. Add them to `public/images/<folder>/` and to `docs/IMAGE-SOURCES.md`.
2. Add an entry to `DETAILS` in `src/data/details.ts`. Leave out any fact that is not confirmed: the page then shows it as pending.
3. Add its texts to `src/i18n/details/en.ts`, `fr.ts` and `ar.ts`.

The page, the category choice and the enquiry form then work without other changes. Properties without an entry keep the simple page.

## Before launch

Remove the `noindex` tag in `index.html`, connect the form (in `src/pages/Contact.tsx`, the timer stands in for the network call), and work through `docs/VALIDATION.md`.

# BHS Hospitality: website demo

Frontend-only demo for client review. No backend, no payments, no real availability, and no request is ever sent.
Texts follow `BHS_Hospitality_Revision_des_textes_FR_EN.docx` (December 2026). The site was first built from `BHS_Hospitality_Brief_Web.pdf` (v02, 21.12.2026) and `BHS_Hospitality_Draft_01.pdf` (18.12.2026). Where they differ, v02 applies. The two Thon property pages follow `BHS_Hospitality_Fiches_Produits.pdf`.

## Run it

```bash
npm install
npm run dev
```

Then open the address shown (normally http://localhost:5173). For a production build: `npm run build`, then `npm run preview`.
When hosting, send unknown paths to `index.html` (single-page application).

## Pages

Every page exists in `/fr` (default), `/en` and `/ar` (right to left). The Arabic texts follow the French and English, but a native speaker still has to proofread them. To take a language off the website, untick it in Settings, Languages (this browser only), or remove it from `languages` in `src/cms/seeds.ts` and `src/config/site.ts` for every visitor.

| Path | Page |
| --- | --- |
| `/en` | Home |
| `/en/accommodation` | Catalogue: tabs, filters, sorting, empty state |
| `/en/accommodation/thon-residence-florence` | Full property page: apartments |
| `/en/accommodation/thon-hotel-bristol-stephanie` | Full property page: hotel |
| `/en/who-we-serve`, `/en/our-services`, `/en/about-us` | Content pages, FAQ |
| `/en/extended-stays` | Extended stays, with its own form |
| `/en/contact` | Two-step enquiry form, adapted to the visitor's profile |
| `/en/privacy-policy`, `/en/cookie-policy`, `/en/legal-notice` | Legal placeholders |
| `/admin` | Admin dashboard and CMS demo, in French (default), English and Arabic. Demo accounts are shown on its sign-in page |
| `/admin/clients` | Client profiles: organisations and individuals, in French only |
| `/espace-client` | Client portal demo, in French, English and Arabic (it follows the language of the website): sign in, create an account, or enter with a demo account |
| `/admin/partners` | Accommodation partners: overview, directory, approval centre, properties, stay requests, messages |
| `/espace-partenaire` | Partner portal demo, in French, English and Arabic: register as an individual or a company, or enter with a demo account |

To see the form's error state, open `/en/contact?simulate=failure`: the first submission fails, the answers are kept and a retry works.

## Structure

```
src/
  admin/              Admin interface, loaded only when `/admin` is opened
  admin/Charts.tsx    Dashboard cards, counted from the demo enquiries. Admin and partner portal colours: `.admin, .partner` in styles/index.css
  admin/texts.fr.ts   French admin interface, by English text. `texts.ar.ts` for Arabic
  cms/model.ts        Shape of all editable content, roles and permissions
  cms/store.ts        Drafts and published versions (localStorage), and how they reach the public pages
  cms/seeds.ts        Starting content, built from the files below
  cms/demo.ts         Demo accounts, sample activity and invented page views
  clients/model.ts    Client data, roles and the access matrix
  clients/access.ts   What each admin role may read and do
  clients/portal.ts   What each client account may read and do
  clients/seed.ts     Fictional clients, requests, quotes, bookings and invoices
  clients/logins.ts   Accounts with a password: sign-up, sign-in, first login
  partners/model.ts   Partner data. `schema.ts` holds the form fields, `rules.ts` the shared calculations
  partners/access.ts  What each admin role may read and do with partners
  partners/portal.ts  What a partner may read and do
  partners/live.ts    How changes reach the other side. Replace this file to use a real service
  partners/site.ts    How a published partner property reaches the website
  partner/            Partner portal pages. Home.tsx is the dashboard, Frame.tsx the menu and header
  admin/graphs.tsx    Dashboard cards shared by the admin and the partner portal, with Timeline.tsx
  admin/partners/     Partner pages of the admin
  portal/             Client portal pages. Entry.tsx holds sign-in and sign-up, stays.tsx the stay cards, NewRequest.tsx the guided request
  config/site.ts      Starting contact details
  data/properties.ts  Starting property data. A missing fact is left out, never guessed
  data/details.ts     Full property pages: categories, photos, services, arrival
  data/countries.ts   Dialling codes of all countries, with flags in public/flags (MIT licence)
  i18n/details/       Texts of the full property pages, in three languages
  i18n/               en.ts (reference), fr.ts, ar.ts. A missing translation fails the build
  utils/criteria.ts   Search criteria, URL format, filtering
  utils/enquiry.ts    Enquiry data, prefill, validation
  components/EnquiryFields.tsx  Fields and notices shared by the two enquiry forms
  components/Founder.tsx  Approved text, not published. See `FOUNDER_APPROVED` in config/site.ts
  utils/requests.ts   Demo requests: samples, plus those sent from this browser (localStorage)
  context/            Enquiry draft, kept in this browser tab only
  components/property/  Sections of the full property page
  components/         Header, Footer, SearchPanel, PropertyCard, Gallery, Faq, ...
  pages/              One file per page
docs/VALIDATION.md    What BHS must confirm before launch
docs/IMAGE-SOURCES.md Origin and permission of the photos
docs/BRAND.md         Logo, colours, typefaces
```

## From enquiry to booking

1. **Enquiry submitted.** The form never reserves anything, and the notice next to each button says so.
2. **Quote prepared**, when BHS records a quote.
3. **Quote sent**, set by BHS. The client sees the quote in the portal from this step.
4. **Accepted by the client**, in the portal, or recorded by BHS.
5. **Confirmed by BHS**, only after acceptance and only by a BHS action. Arrival instructions then appear in the portal.

"Under review" and "Cancelled" complete the list. The rules are in `canBecome` (`utils/requests.ts`) and `canBook` (`clients/deals.tsx`).

## How the admin works

- **Draft, preview, publish.** Editors save drafts. The preview shows the real website with drafts, on desktop or mobile and in each language. Visitors see only published versions.
- **Effective at once, without a draft:** activate or deactivate, delete, and image names, descriptions and credits.
- **Same content.** The public pages read the published version of what the admin edits. An empty translation falls back to French, or to the original text.
- **Storage.** Everything stays in this browser. Another browser or computer shows the starting content. Uploaded images are reduced in size, and only a few dozen fit.
- **Language of the admin.** The globe button changes the interface, not the website. English is written in the components; a text without translation shows in English. The activity log is stored in English and translated on screen.
- **Reset.** Settings, then "Reset the demonstration", restores the starting state.

## How client profiles work

- **Same data on both sides.** The admin and the client portal read the same records, so a change on one side shows on the other. Everything is stored in this browser under `bhs.clients`.
- **Access.** Pages never read the records directly. `access.ts` and `portal.ts` return a copy without the restricted parts, and check the role again on every action. Change the rules in `ACCESS` in `clients/model.ts`; "Gestion des accès" displays them.
- **Try the roles.** The role menu in the admin's top bar switches between the four roles.
- **Accounts.** A client creates an account for one of the four profiles, and it appears in the admin at once. Someone added by BHS or by their organisation chooses a password with "Première connexion". Demo accounts have no password.
- **Passwords** are kept as a salted hash in this browser only. This needs https or localhost. There is no reset by e-mail, because the demo sends none.
- **Internal notes** never reach the portal.
- **Separate from the website form.** "Demandes" lists enquiries from the public form. Requests made in the portal are in the client's profile.
- **Languages.** The French text is the source, passed through `tx()`. English and Arabic for the client portal are in `src/portal/texts.ts`. The admin section `/admin/clients` stays in French.
- **No medical data.** Forms ask for practical needs only.

**Homepage banner:** Website content, Homepage, Hero. Add up to 10 pictures, order them, choose the page each one opens and the time per picture, then publish. They always slide to the left. Visitors can pause them, and they stay still on devices set to reduce movement. A picture linked to a property that it does not show is labelled as representative.

To give a property a full page: add at least one category to it in the admin. To change the starting content for everyone, edit `src/data/` and `src/i18n/`. Confirm in writing that new photos may be used, and log them in `docs/IMAGE-SOURCES.md`.
The admin does not let anyone publish the supplied Thon photos for another property.

## How accommodation partners work

- **BHS stays in the middle.** Clients never see the partner, and partners never receive the client's name, contact details or enquiry reference.
- **Nothing is active without BHS.** Registrations, properties, prices, availability and modifications are submissions. The approved version stays official until someone at BHS approves the new one. Publishing on the website is a separate step.
- **Roles.** Super Administrator: everything, and alone can suspend a partner. Property Manager: reviews, publishes, writes to partners. Reservations Manager: stay requests and booking messages; a Super Administrator can add the permission "Approve partner submissions". Content Manager: approved texts and photos only.
- **Stay requests.** Sent from an enquiry or a client request. A positive answer is not a booking. The booking is recorded only once BHS has confirmed in writing.
- **Messages.** They pass between tabs of the same browser. There is no server. `partners/live.ts` is the only place to change for WebSocket or Supabase Realtime.
- **Commercial terms** are free text and empty at the start. No commission or margin is calculated.
- **Storage.** `bhs.partners` and `bhs.partner-files`, in this browser only. "Reset the demonstration" restores the samples.

## Before launch

**The `/admin`, `/espace-client` and `/espace-partenaire` sign-ins and roles are a simulation and protect nothing.** They run in the browser, and the demo password is in the code. Before launch, the admin needs a server that stores the content, real accounts, permission checks on every request, and privacy rules for guest data.

Remove the `noindex` tag in `index.html`, connect the form (in `src/pages/Contact.tsx`, the timer stands in for the network call), and work through `docs/VALIDATION.md`.

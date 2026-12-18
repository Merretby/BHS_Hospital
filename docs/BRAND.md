# BHS Hospitality — Brand reference

Source inspected: **https://www.bhsagency.com/** (retrieved 2026-12-18).
Only the brand identity (logo, colours, typography) was reused. None of BHS Agency's
business content (medical tourism, administrative services, texts, images) is used.

## Logo

| File in `public/brand/` | Original URL | Size | Use on BHS Agency | Use here |
|---|---|---|---|---|
| `bhs-logo.png` | `/wp-content/uploads/2017/08/logo-bhs-5-cm.png` | 285×119 PNG | Footer widget | Header, mobile menu (light backgrounds) |
| `bhs-logo-small.png` | `/wp-content/uploads/2017/08/logo-bhs-3-cm.png` | 85×37 PNG | Header "dark-scheme" logo | Kept as spare |
| `bhs-logo-white.png` | `/wp-content/uploads/2017/08/Logo-BHS-sans-s.png` | 84×36 PNG, all white | Header "light-scheme" / sticky logo | Footer (dark background) |
| `favicon-32.png`, `favicon-192.png` | `/wp-content/uploads/2017/07/cropped-20216991_…-32x32.png` / `-192x192.png` | | Site icon | Favicon / touch icon |

The logo files are used as-is — not redrawn or recoloured. The word "Hospitality" shown next to
the logo is separate text, not part of the image.

**Limitations:** no SVG or high-resolution master was available on the site. The largest
version is 285×119 px, and the white version is only 84×36 px, so it is shown at its native
height (36 px) to avoid blurring. Ask BHS for a vector logo (SVG/AI/EPS) before launch.

## Colours

| Name | HEX | How it was verified | Usage in BHS Hospitality |
|---|---|---|---|
| Primary — logo teal | `#008A8D` | Most frequent opaque pixel colour in `logo-bhs-5-cm.png` (also `#1B898D` antialias) | Buttons, links, icons, focus (`brand-600`) |
| Secondary — logo leaf green | `#81BA27` | Second-most frequent pixel colour in the logo | Accents, ticks, badges (`leaf-500`) |
| Accent — site accent | `#00AEB3` | Theme CSS `.palette-0` and button/background rules (41 occurrences) | Highlights, rings (`brand-400`) |
| Text | `#222222` | Theme CSS `.palette-2` | Body text (`ink`) |
| Neutral — muted | `#888888` | Theme CSS `.palette-3` | Secondary text (`muted`) |
| Background — light | `#F2F5F8` | Theme CSS `.palette-4` and section backgrounds | Alternating sections (`mist`) |
| Background | `#FFFFFF` | Theme CSS `.palette-1` | Page background |

Colours **added for this site** (not official — tints and shades worked out from the teal and green
above): `brand-50…300`, `brand-500`, `brand-700…950` (e.g. `#0B3F41` for the footer and dark
sections), `leaf-50/100/600/700`, line `#E3E7EC`, ink-soft `#4A4F55`.
All tokens live in one place: `src/styles/index.css` (`@theme`).

## Typography

- BHS Agency uses **Open Sans** for body text and headings (theme CSS) and also loads **Crimson Text** (italic), Montserrat, Raleway and Lato.
- BHS Hospitality: **Open Sans** (body/UI) + **Crimson Text** (display headings, editorial feel).
- Arabic: **Tajawal** (none of the BHS fonts support Arabic).

## Reference sites (patterns only, nothing copied)

- SilverDoor — corporate-accommodation positioning, editorial hero, corporate enquiry flow.
- Booking.com — search bar (destination / dates / guests), filter sidebar, list cards with total price, multi-step checkout.

## Company information used on the site

Taken from bhsagency.com (home, `/a-propos/`, `/contact/`), retrieved 2026-12-18:

- **Name:** BHS — Belgium Hospitality & Service, a relocation agency in central Brussels.
- **Tagline:** « Se sentir autant chez soi qu'ailleurs ».
- **Positioning:** a partner for living and moving in Belgium; accommodation for business and leisure stays of a few days, weeks or longer; multilingual help with no language or cultural barriers.
- **Process:** 4 steps — planning the stay, transfer and logistics, accommodation and assistance, a stress-free relocation.
- **Services kept:** furnished accommodation (apartments, aparthotels, hotels), VIP/airport transfer and transport, administrative help, translation, introduction to neighbourhoods, à la carte services (temporary rental, furniture, conference rooms).
- **Network:** described generically (embassies, hotels, aparthotels, transport partners). Partner brand names are not shown, because they were published in 2017 and may be out of date.
- **Contact:** Résidence & Hotel Agenda, Rue Berckmans 31, 1060 Brussels · +32 2 899 05 99 · +32 483 02 02 25 · contact@bhsagency.com. Opening hours are not published, so they still show a placeholder.

**Deliberately left out:** medical tourism, hospital partners, EFHH (European Foundation for Hospitality and Healthcare), property sales, and leaving-Belgium services.

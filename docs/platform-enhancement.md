# Platform enhancement: locations, customer accounts, icons, reviews

## Database

Two additive migrations; nothing is deleted, truncated or reseeded.

| Migration | Contents |
| --- | --- |
| `202612270011_customer_account_enums` | Adds the `CUSTOMER` role and the `CUSTOMER_ACCOUNT_READ` / `CUSTOMER_ACCOUNT_WRITE` permissions. It is kept separate because PostgreSQL cannot use a new enum value in the transaction that adds it. |
| `202612270012_customer_accounts_locations` | `ServiceLocation` table and `LocationZone` enum. Location and zone on `ServicePrice` and `Booking`. Customer link on `Booking`. Icon fields on `VehicleCategory`. `Service.sortOrder` and `locationPricing`, with `code` made nullable for owner-created services. Indexes and check constraints (a zone requires a location). |

The second migration also:

- marks FUEL as location-priced;
- numbers the existing services in their current order;
- inserts the 20 map cities as **inactive** locations (for booking only; they do not affect the homepage map);
- grants the new customer-account permissions to existing dispatchers.

Apply with `pnpm db:migrate`.

## Fuel delivery by location

**Fixed prices → Cities and locations** (owner only): add, edit, activate or deactivate locations.

- Activating a location makes it bookable.
- The homepage map is set separately: every city except Sokhumi and Tskhinvali glows and is linked by the animated routes (`servedMapCities` in `src/components/hero/georgia-map-data.ts`).
- Prices are added on the same page per service, location and zone (in the city / outside the city).
- A location or zone without a price is shown as "price to be confirmed", never 0.
- While no location is active, FUEL keeps working with its general (location-less) price rules.
- Once a location is active, FUEL bookings must choose a location and zone.

## Customer accounts

**Customer pages:** `/account/register`, `/account/login`, `/account/forgot-password`, `/account/orders` and `/account/settings`.

- Registration always creates a `CUSTOMER` with no permissions. Role and permission fields are rejected.
- Customers cannot sign in to the management or driver areas, and staff cannot sign in to the customer area.
- New bookings made while signed in are linked to the account from the session.
- Earlier guest bookings are never linked by email or phone.
- "My orders" is read-only. The API answers only `GET`; any other method returns 405. Another customer's order returns 404.

**Management → Registered customers** requires `CUSTOMER_ACCOUNT_READ`; changes require `CUSTOMER_ACCOUNT_WRITE`. The owner always has both.

- Deleting a customer anonymises the account, revokes its sessions and keeps its bookings.
- Every change is written to the audit log.

## Vehicle-category icons

**Upload:** SVG, PNG or WebP, up to 512 KB.

- SVG is re-serialised from an allowlist. Scripts, foreign content, `<use>`, `<image>`, entities and external references are rejected. Event handlers, classes and unsafe style values are dropped.
- PNG and WebP are re-encoded to 256 px WebP.

**Recolouring:** monochrome icons can be shown in a brand colour. Multicolour icons keep their colours.

**Serving:** icons are served from `/api/media/<id>` with a sandboxing Content-Security-Policy.

## Google reviews (not yet configured)

The homepage section stays hidden until both variables are set on the server:

```
GOOGLE_PLACES_API_KEY=""   # server-side only; never use a NEXT_PUBLIC_ prefix
GOOGLE_PLACE_ID=""
```

Setup:

1. Enable **Places API (New)** in a Google Cloud project with billing.
2. Create an API key.
3. Restrict the key to Places API (New), and to the server's outbound IPs if the host allows it.
4. Find the business's Place ID with Google's Place ID Finder.

How the integration works:

- Data comes from Place Details (`rating`, `userRatingCount`, `googleMapsUri`, `reviews`) on each page view and is not stored.
- Google returns at most 5 reviews.
- "See all reviews" opens the Google Maps listing. "Leave us a review" opens Google's write-review page for the Place ID.

## Homepage photographs

| File | Source | Licence |
| --- | --- | --- |
| `public/images/hero/tow-flatbed.webp` | Jonathan Reynaga, https://www.pexels.com/photo/a-car-on-a-tow-truck-17429097/ | Pexels licence |
| `public/images/hero/tow-banner.webp` | Crop of `tow-flatbed.webp` | Pexels licence |
| `public/images/hero/roadside-help.webp` | Gustavo Fring, https://www.pexels.com/photo/positive-woman-using-smartphone-near-broken-automobile-in-countryside-during-car-travel-4173086/ (mirrored horizontally) | Pexels licence |

The towing photograph shows the tow company's own markings ("DURAN" on the bed and a logo on the operator's uniform). Replace it with your own photograph when one is available.

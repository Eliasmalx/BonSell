# Product spec (draft)

## Categories
1. Housing: long-term rent, rooms, vacation rentals, sale
2. Vehicles: cars, pickups, scooters, bikes, quads, parts
3. Boats & diving: boats, dive gear, snorkel, kite/windsurf
4. Jobs: hospitality, dive centers, construction, temporary work
5. Services: repairs, cleaning, gardening, transport, lessons
6. Tech & electronics
7. Home & garden
8. Fashion, baby & kids
9. Pets
10. Flea market & free items
11. Events & community

## MVP
- Auth (email and password with email confirmation, or phone with a one-time code), simple profile
- Create listing: up to 8 photos, title, price (USD), category, area, description
- Search and filters: category, area, price; sort by date
- In-app chat plus WhatsApp button
- Seller ratings: 1–5 stars and an optional comment, given from a chat once both people
  have written; one rating per conversation; shown on listings, profiles and chats
- Favorites
- Report listing and basic moderation
- Languages: en, nl, es

## Areas
Kralendijk, Rincon, Playa, Hato, Antriol, Nikiboko, Sorobon, Belnem (confirm list with the user).

## Later
- Verified business profiles, promoted listings, map view.
- Saved searches with push alerts (the `saved_searches` table already exists, there is no UI yet).
- Profile photo upload (`profiles.avatar_url` exists, there is no upload or bucket yet).
- Account deletion and data export (GDPR). Moved out of the MVP on 2026-10-19; to be designed
  before public launch.

# Roadmap: pending work and future ideas

Last reviewed: 2026-10-20. Product scope lives in `docs/product-spec.md`; this file
tracks what is left before launch and what is planned afterwards, with the
technical notes gathered while reviewing each screen.

Status of the MVP features in the spec: auth (email + phone), publishing,
search and filters, chat + WhatsApp, ratings, favorites, reports and the three
languages are implemented. What follows is what is still missing.

---

## 1. Before launch

### 1.1 Gaps in the product

- **Moderation: no notifications yet.** Moderators can read and resolve reports
  and remove or restore listings with `moderate_listing` (audited), working in
  the SQL editor (`docs/moderation.md`). Nobody is told when a report arrives:
  add the report email (3.4) once the domain is verified in Resend. Blocking or
  closing user accounts does not exist yet.
- **No push notifications.** A message sent while the app is closed goes
  unnoticed, so buyers and sellers stop answering each other. Recommended for
  the MVP even though the spec does not list it: `expo-notifications` (new
  dependency, needs approval) plus an Edge Function or database webhook on
  `messages` insert.
- **Listings never expire.** The `expired` status exists but nothing sets it.
  Decide a lifetime (e.g. 60 days with a "renew" action) and add a scheduled job
  (`pg_cron` is available in Supabase).
- **Block users (required by the stores).** Not needed for a web or closed
  test launch, but App Store guideline 1.2 and Google Play's UGC policy reject
  apps without it: build it before the first store submission. Decided: blocking
  hides the blocked user's listings from the blocker's feed, search and
  favorites, besides cutting contact. Plan: `user_blocks (blocker_id,
  blocked_id)` with owner-only RLS; refuse new conversations and messages
  between a blocked pair (either direction) in the insert policies; filter the
  inbox (`get_my_conversations`) and the listing queries; "Block" next to
  "Report" in the chat header and on the public profile; a list of blocked users
  in Profile to unblock.
- **Store identifiers.** Android uses the placeholder `com.anonymous.bonsell`
  and iOS has no `bundleIdentifier` (`app.json`). Set them before the first store
  build; they cannot change afterwards.
- **Account deletion and data export (GDPR).** Deferred from the MVP but must
  exist before the public launch. Today every foreign key from `profiles`
  cascades, so a plain delete would wipe the other party's chats, ratings and
  reports (and let scammers erase evidence). Recommended: anonymize (tombstone
  "Deleted user" profile; delete auth user, contact, favorites, photos; listings
  to `removed`; keep ratings and reports for a limited time) and export the data
  as JSON. Needs the first Edge Function (`service_role`). Open decisions: grace
  period or not, keep or blank the deleted user's messages, report retention
  (proposed 12 months).

### 1.2 Configuration (dashboards and services)

- **Supabase (hosted project)**
  - `supabase db push` for the migrations not yet applied remotely (chat
    integrity, upload and rate limits, reports integrity, listing views,
    security hardening).
  - Authentication → URL Configuration → Redirect URLs: `bonsell://callback`
    and the web URLs (`http://localhost:8081/callback` in development).
  - Authentication → Providers → Email: minimum password length **8** (matches
    `supabase/config.toml` and `src/lib/auth-validation.ts`).
  - Authentication → Providers → Phone: enable it and connect Twilio, or add
    test numbers (e.g. `5997000001=123456`) to try it without SMS costs.
- **Email.** Resend has no verified domain, so emails only reach the Resend
  account owner. Buy a domain and verify it in Resend (free plan: about 3,000
  emails/month). Gmail SMTP with an app password is a free stopgap for testing
  with other addresses.
- **SMS.** Twilio account and sender; in trial mode it only texts verified
  numbers. WhatsApp as the OTP channel is possible later (needs Meta approval).
- **Privacy policy and terms.** The texts in `legal.*` (locale files) are a
  draft. Fill the placeholders in `src/constants/legal.ts` (contact email on the
  domain, operator name), have them reviewed, and confirm the open points:
  minimum age (16), report retention (12 months), the 24-hour moderation target,
  and the applicable law and data protection authority for Bonaire. Use
  `<web URL>/privacy` as the privacy policy URL in both stores.
- **PKCE on native without WebCrypto.** On iOS/Android supabase-js warns
  "WebCrypto API is not supported": the code verifier comes from
  `Math.random()` and the challenge is sent `plain`, not SHA-256. Sign-up and
  the email links still work. Fix before launch with a `crypto` polyfill
  (`getRandomValues` and `subtle.digest`), e.g. on `expo-crypto` (new native
  dependency; postponed on 2026-10-21).
- **`EXPO_PUBLIC_WEB_URL`.** Once there is a domain, set it so the iOS/Android
  apps share real links to listings (today they share only the text).

---

## 2. Deferred on purpose

- **Profile photo upload.** `profiles.avatar_url` exists; there is no upload UI
  or bucket. See 3.5 for the avatar idea, which may replace or complement it.
- **Saved searches with push alerts.** The `saved_searches` table exists; no UI.
  Depends on push notifications (1.1).
- **Link phone and email accounts.** Today they are separate ways in, and each
  creates its own account. Linking would let a user add a phone to an email
  account and vice versa (`auth.updateUser` with verification).
- **Camera when publishing.** Needs the `expo-image-picker` config plugin with
  the camera permission text and a new native build.
- **Small items.** Unread badge on the Chat tab (`get_my_conversations` already
  returns unread counts).

---

## 3. Future features

### 3.1 Custom dialogs instead of native pop-ups

Replace the native alerts with an in-app dialog component that follows the
design system (light/dark, brand font, 44 pt targets). Native `Alert.alert`
does nothing on the web, which is why the code falls back to `confirm()`
there. Remaining places:

- `app/(tabs)/profile.tsx`: sign out confirmation.
- `app/(tabs)/my-listings.tsx`: delete listing confirmation.

Notes: a `ConfirmDialog` built on `Modal` (title, message, cancel, and a
destructive or primary action), focus trapped while open, closed by the back
button on Android and Escape on the web. All the other messages in the app
already use inline banners.

### 3.2 Translate chat messages

A "Translate" action on received messages that shows the text in the app
language (en, nl, es; Papiamento later).

Notes:
- Needs a translation API called from an Edge Function, so the API key never
  ships in the app (e.g. DeepL, Google Cloud Translation, or a self-hosted
  LibreTranslate). Check pricing and which of them support Papiamento.
- Privacy: message text is sent to a third party. Translate only on request
  (not automatically) and mention it in the privacy policy.
- Cache translations per message and language (a `message_translations` table)
  to avoid paying twice, and detect the source language to hide the action when
  it already matches.

### 3.3 Archive or delete a chat (only for oneself)

Notes:
- Store per-participant state, e.g. `conversation_participants_state
  (conversation_id, user_id, archived_at, cleared_at)`, with RLS limited to the
  user's own rows. Nothing is deleted for the other person.
- **Archive:** hide from the inbox; show it again when a new message arrives (or
  keep it archived, to be decided) and add an "Archived" view.
- **Delete:** hide the conversation and every message older than `cleared_at`;
  a new message brings back only the new part, as in WhatsApp.
- `get_my_conversations()` and the thread query would filter on that state.
  Reports must still see the full conversation.

### 3.4 Handling reports: admin panel or email

Two options, which can be combined:

- **Email.** A database webhook or Edge Function on `reports` insert sends each
  report to a moderation address on the app's domain (e.g.
  `moderation@<domain>`) through Resend. Quick to build; needs the verified
  domain (1.2). Moderators then act in the Supabase dashboard.
- **Admin panel.** In-app (or a separate web) screens for moderators: list open
  reports, see the reported listing/user/message, and resolve, dismiss or take
  the listing down. The backend exists: `moderate_listing` (audited in
  `moderation_actions`) and the moderators' RLS access to reports.

A sensible path: email notifications first, admin panel when volume grows.

### 3.5 Custom avatars

Let users pick an illustrated avatar instead of (or besides) uploading a photo.
Themes: the island (flamingos, iguanas, donkeys, diving, kitesurfing, salt
pans) and the categories, or both combined (e.g. a mechanic flamingo for
vehicles, a diver iguana for boats & diving).

Notes:
- Store a preset key (e.g. `profiles.avatar_preset`) rather than an image URL:
  no upload, no bucket, nothing to moderate, and no personal photo needed (good
  for privacy).
- `UserAvatar` would render the preset when there is no photo.
- The art needs a consistent style and the brand palette (`src/theme/colors.ts`);
  if it is generated with AI tools, check the licence allows commercial use.
- Ship a first small set (8–12) and grow it.

### 3.6 Category-specific fields when publishing

Extra fields per category, like the "condition" field that is already hidden
for categories where it makes no sense. Examples:

- Vehicles: make, model, year, mileage, colour, transmission, fuel.
- Housing: rent or sale, bedrooms, bathrooms, furnished, available from.
- Boats & diving: type, length, engine, gear size.
- Jobs: contract type, schedule, salary range.
- Pets: species, age; Fashion: size, gender.

Notes:
- One `listings.attributes jsonb` column plus a per-category field definition in
  code (labels via i18n, types, allowed values), validated in the app and in
  the database (a check function per category, or a `category_fields` table).
- Show them on the listing detail and add the useful ones as Home filters
  (e.g. year range for vehicles, bedrooms for housing), with a GIN index on
  `attributes`.
- Keep every extra field optional at first, so publishing stays quick.

---

## 4. Suggested order

1. Store identifiers (quick, blocks the first build).
2. Hosted Supabase configuration and `db push`.
3. Moderation: report emails or admin panel (3.4).
4. Push notifications for chat (1.1).
5. Listing expiry (1.1).
6. Account deletion and data export, and blocking users (both before the
   first store submission).
7. Then, as needed: custom dialogs (3.1), chat archive/delete (3.3),
   category fields (3.6), avatars (3.5), chat translation (3.2), and the
   deferred items in section 2.

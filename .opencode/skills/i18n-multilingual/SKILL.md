---
name: i18n-multilingual
description: Internationalization rules for en, nl, es (papiamento later) using i18next. Use when adding or changing any user-visible text.
---
## Rules
- Locale files in `src/i18n/locales/{en,nl,es}.json`; English is the source of truth.
- Keys are namespaced by feature (`listing.create.title`). No concatenated sentences; use interpolation and plurals.
- Add keys to all locales in the same change. If unsure of a translation, mark it with a `TODO(translate)` note and tell the user.
- Format prices and dates with `Intl` using the active locale; currency is USD.
- Category and area names come from the database with translated labels, not hard-coded.

# Bonaire Classifieds — Agent Instructions

## Project
Mobile classifieds marketplace for Bonaire (Caribbean Netherlands), Milanuncios-style.
Small market (~25k people), tourism/diving economy, currency USD.
Product scope and categories: see `docs/product-spec.md`.

## Language rules
- Talk to the user in **Spanish**.
- Code, comments, commits, filenames and docs in **English**.
- UI text always goes through i18n (en, nl, es first; papiamento later). Never hard-code user-facing strings.

## Stack (defaults — ask before changing)
- Expo (React Native) + TypeScript strict + Expo Router
- Supabase: Postgres, Auth, Storage, Realtime, Row Level Security
- TanStack Query for server state, i18next for translations
- Tests: Jest + React Native Testing Library

## Commands (available once the project is scaffolded)
- `npm run start` — Expo dev server
- `npm run lint` / `npm run typecheck` / `npm test`

## Rules
- Never invent requirements, APIs, env values or table names. If something is ambiguous, ask.
- For changes touching 3+ files, propose a short plan first and wait for approval.
- Never read, print or commit `.env` or secrets. Use `.env.example` for names only.
- Database changes only through migrations in `supabase/migrations/`. Every table has RLS enabled.
- Prices are stored as integer cents in USD.
- Privacy (GDPR applies): collect the minimum personal data; never expose phone/email publicly unless the user opts in.
- Prefer small, reviewable commits. Run lint, typecheck and tests before declaring work done.

## Design system
- UI work must use `src/theme/tokens.ts` and follow `.opencode/skills/ui-design-system/SKILL.md`.
- The `frontend-design` skill is used for layout and aesthetic quality only; it never overrides the design-system color tokens.

## Brand
- Name "bon trato" (displayed as "bon trato."), slogan "Island deals, made simple" via i18n `brand.tagline`. Slug and scheme stay `bonsell` (Supabase auth redirects).
- Font: Plus Jakarta Sans, weights 400/500/600/700/800, loaded in `app/_layout.tsx`. Use `typeScale` / `fontFamily` from `src/theme/tokens.ts`; never `fontWeight` with the brand font.
- Logo: use `<Logo variant="full" | "mark" />` from `src/components/logo.tsx` only. Never redraw, recolor, stretch or crop it by hand.
- Colors, fonts and logo come only from the tokens (`src/theme/tokens.ts`, palettes in `src/theme/colors.ts`) and `assets/brand/`. Full rules: `.opencode/skills/ui-design-system/SKILL.md` → "Brand".

## Skills and agents
- Skills in `.opencode/skills/`: expo-react-native, supabase-rls-migrations, i18n-multilingual, listing-safety, frontend-design.
- Subagents: `@reviewer` (read-only code review), `@db-architect` (schema and RLS design).
- Commands: `/new-feature`, `/review`, `/add-migration`.

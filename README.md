# bon trato.

_Island deals, made simple._

A classifieds marketplace app for Bonaire (Caribbean Netherlands): buy, sell and
rent locally. Prices are in USD, and the app is in English, Dutch and Spanish.

The scope, categories and MVP features are in [docs/product-spec.md](docs/product-spec.md).
Planned work is in [docs/roadmap.md](docs/roadmap.md).

## Stack

- [Expo](https://expo.dev) (React Native) with TypeScript strict and Expo Router; runs on Android, iOS and web
- [Supabase](https://supabase.com): Postgres with Row Level Security, Auth, Storage, Realtime
- TanStack Query for server state, zod for validating API data
- i18next for translations (`src/i18n/`)
- Sentry for error reports from release builds
- Jest and React Native Testing Library; pgTAP for database tests

## Getting started

Requirements: Node.js LTS, and the [Supabase CLI](https://supabase.com/docs/guides/cli)
for database work. Docker is only needed to run Supabase locally.

```bash
npm install
cp .env.example .env   # then fill in the values
npm run start          # Expo dev server (Expo Go, emulator or web)
```

`.env.example` lists the variables. Only public `EXPO_PUBLIC_*` values go in `.env`,
and `.env` is never committed.

| Variable                        | Required | Where to get it                                        |
| ------------------------------- | -------- | ------------------------------------------------------ |
| `EXPO_PUBLIC_SUPABASE_URL`      | yes      | Supabase Dashboard → Project Settings → API            |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | yes      | Supabase Dashboard → Project Settings → API            |
| `EXPO_PUBLIC_WEB_URL`           | no       | Public web address, used in links shared from the apps |
| `EXPO_PUBLIC_SENTRY_DSN`        | no       | Sentry → Project Settings → Client Keys                |

### Native builds

`npm run android` / `npm run ios` compile a development build (`expo run:*`).
These need the Android SDK (`ANDROID_HOME`) and a JDK 17 or newer (`JAVA_HOME`; the
one bundled with Android Studio works), or Xcode on macOS. The `android/` and `ios/` folders are generated and not tracked in git.

## Database

The schema lives in [supabase/migrations/](supabase/migrations/). Change it only
through new migrations, and give every table Row Level Security.

```bash
npx supabase start       # local stack (Docker)
npx supabase db reset    # apply migrations and supabase/seed.sql locally
npx supabase test db     # pgTAP tests in supabase/tests/database/
npx supabase db push     # apply new migrations to the linked project
```

`supabase/seed.sql` creates test users and listings for local development only.

Auth email delivery (SMTP) is set up in [docs/auth-setup.md](docs/auth-setup.md).
Report moderation is described in [docs/moderation.md](docs/moderation.md).

## Scripts

| Command             | What it does                     |
| ------------------- | -------------------------------- |
| `npm run start`     | Expo dev server                  |
| `npm run web`       | Dev server opened in the browser |
| `npm run lint`      | ESLint (`expo lint`)             |
| `npm run typecheck` | TypeScript (`tsc --noEmit`)      |
| `npm test`          | Jest test suites                 |
| `npm run format`    | Prettier                         |

Run lint, typecheck and tests before committing.

## Project structure

```
app/                 Screens and routes (Expo Router)
src/features/<name>/ Feature modules: api.ts, hooks/, components/, __tests__/
src/components/      Shared UI components
src/hooks/           Shared hooks
src/lib/             Supabase client, validation and other shared logic
src/i18n/            Translations (en, nl, es)
src/theme/           Design tokens (tokens.ts) and color palettes
assets/brand/        Logo, icons and splash images
supabase/            Migrations, seed data and database tests
docs/                Product spec, roadmap, setup guides and audits
```

## Conventions

- Code, comments, commits and docs are in English. All UI text goes through i18n,
  in every locale.
- Colors, fonts and the logo come only from `src/theme/tokens.ts` and `assets/brand/`.
  See `.opencode/skills/ui-design-system/SKILL.md`.
- Prices are stored as integer cents (USD).
- Privacy (GDPR): collect the minimum personal data. Phone numbers are shown only to
  signed-in users, and only when the seller opts in.

The full rules for contributors and coding agents are in [AGENTS.md](AGENTS.md), and
the skills are in `.opencode/skills/`.

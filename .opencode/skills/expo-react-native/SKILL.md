---
name: expo-react-native
description: Conventions for building screens, navigation and components in this Expo (React Native) + TypeScript app. Use when creating or editing app UI or routes.
---
## When to use
Any work on screens, components, navigation or hooks in the mobile app.

## Rules
- Expo Router file-based routes under `app/`; shared UI in `src/components/`; data hooks in `src/features/<feature>/`.
- TypeScript strict; no `any`. Validate API data with zod at the boundary.
- Lists use `FlashList` or `FlatList`, never `ScrollView` with `.map` for listings.
- Images: request resized variants, show placeholders, compress before upload (max ~1600px, quality ~0.7).
- Every screen handles loading, empty and error states.
- All text via `t('key')`. Accessibility labels on touch targets.
- Check current Expo SDK docs (Context7 MCP) before using an API you are unsure about.

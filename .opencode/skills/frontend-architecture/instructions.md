# Skill: frontend-architecture

## Purpose

Enforce small, maintainable React Native (Expo + TypeScript) components. Keep files easy to debug, test and review.

## Rules (Hard)

- **Max lines:**
  - UI components (atoms/molecules) ≤ 150
  - Screens ≤ 200
  - Custom hooks ≤ 120
  - Utils/helpers ≤ 80

  Screens and hooks are hard limits. For presentational components (mostly
  layout and styles, no data fetching) and pure utils that have their own tests,
  the limits are a target, not a rule: split them when a new responsibility
  appears, not just to cut lines (decided 2026-10-21). Their sizes were 157–230
  lines (components) and 84–134 (utils) at that time; do not let them grow.
  Line counts are measured after `npm run format` (Prettier).
- **Separation of concerns:** Logic in custom hooks (`use*.ts`), UI in presentational components. Screens are thin orchestrators.
- **Colocation:** Feature-specific code under `src/features/<feature>/`. Reusable global under `src/components/`.
- **TypeScript strict:** No `any`. Export explicit types from `types/` or colocated.
- **i18n:** All user-visible strings via `t('key')` (i18next). Add to all locales (en, nl, es).
- **Accessibility:** Labels on touch targets (≥ 44x44), `accessibilityLabel`/`accessibilityRole`, respect reduced motion.
- **Theme:** Use the tokens from `@/theme/tokens` (`useTheme()` for colors, `spacing`, `radius`, `typeScale`, `fontFamily`). Support light/dark.
- **States:** Every data-fetching screen must handle loading/empty/error.
- **No inline giant objects:** Split props, prefer composition.
- **Hooks order:** All hooks called unconditionally before any early return.
- **Small, explicit props:** Avoid passing entire objects when only few fields used.

## When to use

Use when creating/editing components/screens under `app/`, `src/components/`, or `src/features/`, especially if:
- File > 150 lines (component) or > 180 lines (screen)
- Has mixed concerns (UI + fetch + validation together)
- Multiple responsibilities in one file

## Refactor Guidelines

1. **Identify responsibilities** – Extract form, uploader, selectors, list, header, actions separately.
2. **Extract logic** – Move fetch/validation/submit/compression to `hooks/use*.ts`.
3. **Split UI** – Create small presentational subcomponents (< 150 lines).
4. **Move types** – Co-locate in `types/*.ts` or per feature.
5. **Verify hooks** – Ensure hooks order stable, no early return before hooks.
6. **Clean up** – Remove dead code, tighten types, add i18n/a11y.
7. **Verify** – Run `npm run typecheck`, `npm run lint`, `npm test -- --watchAll=false`.

## Checklist

- [ ] File length within limits
- [ ] Logic extracted to custom hooks
- [ ] Subcomponents < 150 lines
- [ ] Types explicit, no `any`
- [ ] All strings via `t('key')`
- [ ] Accessibility labels on interactive elements
- [ ] Theme tokens used, light/dark OK
- [ ] Loading/empty/error covered (if data-fetching)
- [ ] No early return before hooks
- [ ] Composition used over prop drilling
- [ ] Tests/typecheck/lint pass

## Notes

- Screens are **thin orchestrators**: wire hooks + pass props to presentational components.
- Colocation by feature keeps debug easier: `src/features/publish/components/`, `src/features/publish/hooks/`, `src/features/publish/types/`.
- Prefer `useCallback`/`useMemo` only when needed. Don't over-abstract.
- Keep imports clean with `@/` alias.
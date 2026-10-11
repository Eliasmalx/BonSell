# NOTICE — frontend-design skill

This folder contains a modified copy of the `frontend-design` skill published by
Anthropic in the `anthropics/skills` repository.

## Source

- Upstream: https://github.com/anthropics/skills
- Path: `skills/frontend-design/`
- Upstream file: `SKILL.md`
- Retrieved: 2026-10-11
- License: Apache License 2.0 (see `LICENSE.txt` in this folder, copied verbatim
  from upstream, 10 174 bytes)

## Changes

`SKILL.md` is a derivative work. It has been adapted for this project (Expo /
React Native + TypeScript, not a web/CSS target). Modifications to the upstream
text are marked inline with `> Adapted:`. The list of changes:

1. New `name` and `description` frontmatter scoped to this app and to UI changes
   under `app/` and `src/components/`.
2. Added `## Scope`: activates the full two-pass process only for new screens,
   redesigns and new components; trivial changes (spacing, a color, a label, an
   interpolation) require only the quality floor.
3. Added precedence: this skill yields to `expo-react-native`,
   `i18n-multilingual` and `listing-safety`.
4. Reworded the "hero" guidance to refer to the top of a screen rather than a
   web page hero.
5. Replaced hover/motion guidance with React Native equivalents: `Pressable`
   pressed/disabled states, and `AccessibilityInfo.isReduceMotionEnabled()` /
   Reanimated `useReducedMotion()` in place of `prefers-reduced-motion`.
6. Added a "Layout" clause tying the design plan's tokens to
   `src/constants/theme.ts` instead of allowing a parallel token system.
7. Replaced the CSS-selector-specificity warning with the React Native
   equivalent (style spreads cancelling each other out, padding/margin between
   sections, `style` prop overwriting a variant).
8. Reworked the quality floor for native accessibility: smallest supported
   device, system font scale / Dynamic Type, minimum 4.5:1 body-text contrast,
   colour never the only carrier of meaning.
9. Replaced "take screenshots" with this project's tooling (`npx expo start
   --web`, device/simulator capture) and light/dark verification.
10. Added the i18n requirement to the writing section: every user-visible string
    goes through `t('key')` and `src/i18n/locales/{en,nl,es}.json`, never inline
    in JSX; English is the source of truth; uncertain translations are marked
    `TODO(translate)`.

All other text is unmodified from upstream.

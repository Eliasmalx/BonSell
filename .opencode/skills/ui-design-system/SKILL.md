---
name: ui-design-system
description: Mandatory Bonaire Classifieds design-system rules for UI work.
---

# UI Design System

Use `src/theme/tokens.ts` as the single source of truth for colors, spacing,
radius and typography. The palette is specific to Bonaire Classifieds and
overrides generic or default color choices from other design guidance.

## Rules

- Never hard-code hex values in components; read colors from the theme tokens.
- Keep the visual proportion near 60% sand/white, 30% turquoise and 10% coral.
- The primary button (the main action of a screen) is turquoise (`primary`),
  at most one per screen; secondary actions use the outline or neutral styles.
  Coral is an accent (favorites, small highlights), not a button color
  (decided 2026-10-21).
- Yellow highlight always uses dark text, never white text.
- Do not use pure pink as a brand color.
- Keep interactive targets at least 44x44 points.
- Meet WCAG AA contrast: 4.5:1 for normal text.
- The original coral `#E5533D` is reserved for non-text emphasis or large bold
  text; use the accessible coral token for normal button text.
- Allow Dutch copy to wrap; do not give labels fixed widths.
- Every screen must support light and dark mode and provide loading, empty and
  error states where the state can occur.

## Brand

Name **bon trato** (displayed as "bon trato."), slogan "Island deals, made
simple". Colors, fonts and the logo come **only** from the tokens and from
`assets/brand/`. Do not invent brand elements, taglines, colors or fonts.

### Sources of truth

| What | Where |
| --- | --- |
| Color palettes (light/dark) | `src/theme/colors.ts`, re-exported by `src/theme/tokens.ts` |
| Font families and type scale | `fontFamily`, `typeScale` in `src/theme/tokens.ts` |
| Logo component | `src/components/logo.tsx` |
| Brand name, slogan, logo label | i18n keys `common.appName`, `brand.tagline`, `brand.logoLabel` |
| Logo and icon files | `assets/brand/` |
| Generated rasters (splash, favicon, web icons, manifest) | `scripts/brand/generate-icons.mjs` |
| Native/web config colors | `app.config.ts` (reads the tokens) |

### Typography

- Font: Plus Jakarta Sans, weights 400, 500, 600, 700 and 800 only.
- Use `ThemedText` variants or `typeScale` (display, h1, h2, h3, body,
  bodySmall, caption, button). Display/h1 are bold/extrabold with slight
  negative letter spacing; body is 400/500; buttons are 600.
- Pick weights with `fontFamily.<weight>`, never `fontWeight`: custom fonts
  need one family per weight, otherwise Android and web synthesize fake bold.
  `ThemedText` converts a stray `fontWeight` override for you.
- Every text, button, input, tab and chip must use the brand font; web falls
  back to `system-ui, sans-serif`.

### Logo usage

- Always render `<Logo variant="full" />` (mark + wordmark) or
  `<Logo variant="mark" />`; it picks the light or dark file from the theme.
- Minimum width: 120 px for the full logo, 24 px for the mark.
- Clear space: at least 1/4 of the mark height on every side (the component
  adds it).
- Never on busy backgrounds (photos, patterns); use the background or surface
  tokens.
- Never recolor, stretch, crop, rotate, add effects or redraw it.
- Header: logo at 33 px height linking to Home; it falls back to the mark when
  the back button and title leave no room.
- Accessibility label is "bon trato" (`brand.logoLabel`).

### Brand files

- `logo-light.svg`, `logo-dark.svg`: source logos. `logo-*-cropped.svg` are
  the same files with the viewBox cropped to the content
  (`scripts/brand/crop-logos.mjs`); the app uses the cropped ones.
- `icon-mark.svg`, `icon-mark-dark.svg`: square mark.
- `app-icon-1024.png`: app icon (iOS-safe: square, full bleed, opaque).
- `adaptive-foreground.png`: Android adaptive foreground (content inside the
  central 66%); background is the `primary` token.
- `generated/`: splash marks and favicon, produced by the script. Re-run
  `node scripts/brand/generate-icons.mjs` after changing a source file or a
  token; do not edit generated files by hand.

The `frontend-design` skill remains responsible for layout and aesthetic
quality. It does not override these color choices or the brand rules.

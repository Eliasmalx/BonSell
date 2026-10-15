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
- Use at most one coral primary button per screen for the main action.
- Use turquoise or neutral styles for secondary actions.
- Yellow highlight always uses dark text, never white text.
- Do not use pure pink as a brand color.
- Keep interactive targets at least 44x44 points.
- Meet WCAG AA contrast: 4.5:1 for normal text.
- The original coral `#E5533D` is reserved for non-text emphasis or large bold
  text; use the accessible coral token for normal button text.
- Allow Dutch copy to wrap; do not give labels fixed widths.
- Every screen must support light and dark mode and provide loading, empty and
  error states where the state can occur.

The `frontend-design` skill remains responsible for layout and aesthetic
quality. It does not override these color choices.

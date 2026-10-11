export type AreaOption = {
  id: number;
  slug: string;
  label: string;
};

/**
 * Bonaire areas. Mirrors the `public.areas` reference table seeded in
 * `20261009100100_reference_categories_areas.sql` (identity ids follow the
 * insert order). Area names are proper nouns and are the same across locales.
 *
 * TODO: read these from the `areas` table instead of hard-coding, so area
 * labels can be translated and kept in sync with the database.
 */
export const areas: AreaOption[] = [
  { id: 1, slug: 'kralendijk', label: 'Kralendijk' },
  { id: 2, slug: 'rincon', label: 'Rincon' },
  { id: 3, slug: 'playa', label: 'Playa' },
  { id: 4, slug: 'hato', label: 'Hato' },
  { id: 5, slug: 'antriol', label: 'Antriol' },
  { id: 6, slug: 'nikiboko', label: 'Nikiboko' },
  { id: 7, slug: 'sorobon', label: 'Sorobon' },
  { id: 8, slug: 'belnem', label: 'Belnem' },
];

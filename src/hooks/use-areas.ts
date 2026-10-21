import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';

import { useSupabase } from '@/lib/supabase';

export type Area = {
  /** Database id (`listings.area_id`, `profiles.area_id`). Differs between environments. */
  id: string;
  slug: string;
};

/**
 * Name of an area in the active language (`areas.<slug>` in the locale files).
 * Names are proper nouns, but they stay in i18n like category names; unknown
 * slugs fall back to the slug itself.
 */
export function areaLabel(t: TFunction, slug: string): string {
  return t(`areas.${slug}`, { defaultValue: slug });
}

/** Active areas from the database, ordered by `sort_order`. */
export function useAreas() {
  const supabase = useSupabase();

  return useQuery({
    queryKey: ['areas'],
    enabled: !!supabase,
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<Area[]> => {
      const { data, error } = await supabase!
        .from('areas')
        .select('id, slug')
        .order('sort_order', { ascending: true });

      if (error) throw error;

      return (data ?? []).map((row) => ({ id: String(row.id), slug: String(row.slug) }));
    },
  });
}

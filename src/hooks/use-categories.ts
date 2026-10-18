import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { ComponentProps } from 'react';

import { useSupabase } from '@/lib/supabase';

export type CategoryIconName = ComponentProps<typeof Ionicons>['name'];

export type Category = {
  id: string;
  slug: string;
  icon: CategoryIconName;
};

/** Line icon per category slug. Labels come from i18n (`categories.<slug>`). */
export const categoryIcons: Record<string, CategoryIconName> = {
  housing: 'home-outline',
  vehicles: 'car-outline',
  'boats-diving': 'boat-outline',
  jobs: 'briefcase-outline',
  services: 'construct-outline',
  'tech-electronics': 'phone-portrait-outline',
  'home-garden': 'leaf-outline',
  'fashion-baby-kids': 'shirt-outline',
  pets: 'paw-outline',
  'flea-market-free': 'pricetag-outline',
  'events-community': 'calendar-outline',
};

export const fallbackCategoryIcon: CategoryIconName = 'pricetag-outline';

export function getCategoryIcon(slug: string | undefined): CategoryIconName {
  return (slug && categoryIcons[slug]) || fallbackCategoryIcon;
}

/** Active categories from the database, ordered by `sort_order`. */
export function useCategories() {
  const supabase = useSupabase();

  return useQuery({
    queryKey: ['categories'],
    enabled: !!supabase,
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase!
        .from('categories')
        .select('id, slug')
        .order('sort_order', { ascending: true });

      if (error) throw error;

      return (data ?? []).map((row) => ({
        id: String(row.id),
        slug: String(row.slug),
        icon: getCategoryIcon(String(row.slug)),
      }));
    },
  });
}

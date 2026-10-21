import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth-provider';
import { useSupabase } from '@/lib/supabase';

/** How long `toggleFailed` stays true after a failed toggle. */
export const FAVORITE_ERROR_MS = 4000;

/**
 * The signed-in user's favorite listing ids, with an optimistic toggle.
 * RLS on `favorites` restricts every query to the current user's own rows.
 * A failed toggle reverts the heart and sets `toggleFailed` for a few seconds,
 * so the screen can say why it flipped back.
 */
export function useFavoriteIds() {
  const supabase = useSupabase();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [ids, setIds] = useState<ReadonlySet<string>>(() => new Set());
  const [toggleFailed, setToggleFailed] = useState(false);

  useEffect(() => {
    if (!toggleFailed) return;
    const timer = setTimeout(() => setToggleFailed(false), FAVORITE_ERROR_MS);
    return () => clearTimeout(timer);
  }, [toggleFailed]);

  const refresh = useCallback(async () => {
    if (!supabase || !userId) {
      setIds(new Set());
      return;
    }
    const { data, error } = await supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', userId);
    if (!error && data) setIds(new Set(data.map((row) => String(row.listing_id))));
  }, [supabase, userId]);

  const toggle = useCallback(
    async (listingId: string) => {
      if (!supabase || !userId) return;
      const wasFavorite = ids.has(listingId);
      const apply = (favorite: boolean) =>
        setIds((current) => {
          const next = new Set(current);
          if (favorite) next.add(listingId);
          else next.delete(listingId);
          return next;
        });

      apply(!wasFavorite);
      const { error } = wasFavorite
        ? await supabase
            .from('favorites')
            .delete()
            .eq('user_id', userId)
            .eq('listing_id', listingId)
        : await supabase.from('favorites').insert({ user_id: userId, listing_id: listingId });
      if (error) {
        apply(wasFavorite);
        setToggleFailed(true);
      }
    },
    [ids, supabase, userId],
  );

  return { ids, refresh, toggle, toggleFailed, signedIn: Boolean(userId) };
}

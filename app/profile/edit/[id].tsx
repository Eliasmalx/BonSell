import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PublishForm } from '@/components/publish-form';
import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { useListingEditor } from '@/hooks/use-listing-editor';
import { useAuth } from '@/lib/auth-provider';
import { goBackOr } from '@/lib/navigation';
import { formatCentsForInput } from '@/lib/price';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';
import { reportError } from '@/lib/monitoring';

type ListingRow = {
  title: string;
  description: string;
  price_cents: number;
  condition: string | null;
  is_negotiable: boolean;
  category_id: number;
  area_id: number;
  listing_images: { storage_path: string; thumb_path: string | null; sort_order: number }[] | null;
};

/** Edit a listing's photos, text, category, area and price. Status is changed from the listing or "My listings". */
export default function EditListingScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const userId = user?.id;
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'notFound' | 'error'>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const onSaved = useCallback(() => goBackOr('/(tabs)/my-listings'), []);
  const { formProps, load } = useListingEditor('edit', onSaved);

  useEffect(() => {
    if (!supabase || !userId || !id) return;
    let active = true;
    const fetchListing = async () => {
      // Deleted listings and those removed by moderation cannot be edited (RLS refuses the update).
      const { data, error } = await supabase
        .from('listings')
        .select(
          'title, description, price_cents, condition, is_negotiable, category_id, area_id, listing_images (storage_path, thumb_path, sort_order)',
        )
        .eq('id', id)
        .eq('user_id', userId)
        .not('status', 'in', '(removed,deleted)')
        .maybeSingle();
      if (!active) return;
      if (error) {
        reportError('Load listing for edit', error);
        setLoadState('error');
        return;
      }
      if (!data) {
        setLoadState('notFound');
        return;
      }
      const listing = data as ListingRow;
      // Existing photos are shown by public url; the url maps back to the stored file.
      const photos = [...(listing.listing_images ?? [])].sort(
        (a, b) => a.sort_order - b.sort_order,
      );
      const uploaded: Record<string, string> = {};
      const thumbs: Record<string, string> = {};
      const images = photos.map((photo) => {
        const url = supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(photo.storage_path)
          .data.publicUrl;
        uploaded[url] = photo.storage_path;
        if (photo.thumb_path) thumbs[photo.storage_path] = photo.thumb_path;
        return url;
      });
      load({
        values: {
          title: listing.title,
          description: listing.description ?? '',
          price: formatCentsForInput(listing.price_cents),
          categoryId: String(listing.category_id),
          areaId: String(listing.area_id),
          condition: listing.condition,
          isNegotiable: listing.is_negotiable,
        },
        images,
        resume: { listingId: String(id), uploaded, thumbs },
      });
      setLoadState('ready');
    };
    void fetchListing();
    return () => {
      active = false;
    };
  }, [supabase, userId, id, reloadKey, load]);

  if (loadState === 'loading') {
    return (
      <Screen title={t('listing.edit')}>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (loadState === 'notFound') {
    return (
      <Screen title={t('listing.edit')}>
        <EmptyState title={t('listing.notFound')} description={t('listing.notFoundDesc')} />
      </Screen>
    );
  }

  if (loadState === 'error') {
    return (
      <Screen title={t('listing.edit')}>
        <ErrorState
          title={t('listing.fetchError')}
          actionLabel={t('common.retry')}
          onAction={() => {
            setLoadState('loading');
            setReloadKey((key) => key + 1);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen title={t('listing.edit')}>
      <PublishForm {...formProps} />
    </Screen>
  );
}

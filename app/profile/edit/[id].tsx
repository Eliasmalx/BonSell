import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Alert, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { ThemedCheckbox } from '@/components/themed-checkbox';
import { FormScrollView } from '@/components/form-scroll-view';
import { LoadingState } from '@/components/states';
import { Spacing } from '@/constants/theme';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';
import {
  LISTING_DESCRIPTION_MAX,
  LISTING_TITLE_MAX,
  listingTextLimits,
  validateListingText,
  type ListingTextErrors,
} from '@/lib/listing-validation';
import { formatCentsForInput, nextPriceInput, parsePriceToCents } from '@/lib/price';

export default function EditListingScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [priceError, setPriceError] = useState(false);
  const [status, setStatus] = useState('active');
  const [condition, setCondition] = useState<string | null>(null);
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [textErrors, setTextErrors] = useState<ListingTextErrors>({});

  useEffect(() => {
    if (!supabase || !id || !user) return;
    const fetch = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single();
      if (!error && data) {
        setTitle(data.title);
        setDescription(data.description);
        setPrice(formatCentsForInput(data.price_cents));
        setStatus(data.status);
        setCondition(data.condition);
        setIsNegotiable(data.is_negotiable);
      }
      setLoading(false);
    };
    fetch();
  }, [supabase, id, user]);

  if (!supabase || !user) {
    return null;
  }

  const handleSave = async () => {
    const nextTextErrors = validateListingText(title, description);
    setTextErrors(nextTextErrors);
    const priceCents = parsePriceToCents(price);
    setPriceError(priceCents === null);
    if (nextTextErrors.title || nextTextErrors.description || priceCents === null) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('listings')
        .update({
          title: title.trim(),
          description: description.trim(),
          price_cents: priceCents,
          condition,
          is_negotiable: isNegotiable,
          status,
        })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw error;
      Alert.alert(t('common.success'), t('listing.saved'));
      router.back();
    } catch (err) {
      Alert.alert(t('common.error'), String(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  const statusOptions = [
    { value: 'active', label: t('listing.status.active') },
    { value: 'paused', label: t('listing.status.paused') },
    { value: 'sold', label: t('listing.status.sold') },
  ];

  const conditionOptions = [
    { value: 'new', label: t('publish.conditions.new') },
    { value: 'like_new', label: t('publish.conditions.likeNew') },
    { value: 'good', label: t('publish.conditions.good') },
    { value: 'fair', label: t('publish.conditions.fair') },
    { value: 'poor', label: t('publish.conditions.poor') },
  ];

  return (
    <Screen title={t('listing.edit')}>
      <FormScrollView contentContainerStyle={styles.container}>
        {/* Grouped so the label and the counter stay close to their field. */}
        <View>
          <ThemedTextInput
            label={t('publish.titleLabel')}
            value={title}
            onChangeText={setTitle}
            maxLength={LISTING_TITLE_MAX}
            showCharacterCount
            error={textErrors.title ? t(textErrors.title, listingTextLimits) : null}
          />
        </View>
        <View>
          <ThemedTextInput
            label={t('publish.descriptionLabel')}
            value={description}
            onChangeText={setDescription}
            maxLength={LISTING_DESCRIPTION_MAX}
            multiline
            numberOfLines={4}
            style={styles.descriptionInput}
            showCharacterCount
            error={textErrors.description ? t(textErrors.description, listingTextLimits) : null}
          />
        </View>
        <ThemedTextInput
          label={t('publish.priceLabel')}
          placeholder={t('publish.pricePlaceholder')}
          value={price}
          onChangeText={(text) => setPrice((previous) => nextPriceInput(previous, text))}
          keyboardType="decimal-pad"
          error={priceError ? t('publish.priceRequired') : null}
        />
        <ThemedSelect
          label={t('listing.status.label')}
          value={status}
          onChange={setStatus}
          accessibilityLabel={t('listing.status.label')}
          options={statusOptions}
        />
        <ThemedSelect
          label={t('publish.conditionLabel')}
          value={condition}
          onChange={setCondition}
          accessibilityLabel={t('publish.conditionLabel')}
          options={conditionOptions}
        />
        <ThemedCheckbox
          label={t('publish.negotiableLabel')}
          checked={isNegotiable}
          onChange={setIsNegotiable}
        />
        <ThemedButton
          title={saving ? t('common.loading') : t('common.save')}
          onPress={handleSave}
          disabled={saving}
          fullWidth
        />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three, paddingTop: Spacing.two },
  descriptionInput: { minHeight: 112, textAlignVertical: 'top' },
});

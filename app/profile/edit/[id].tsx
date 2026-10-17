import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { Spacing } from '@/constants/theme';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';

export default function EditListingScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceCents, setPriceCents] = useState('');
  const [status, setStatus] = useState('active');
  const [condition, setCondition] = useState<string | null>(null);
  const [isNegotiable, setIsNegotiable] = useState(false);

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
        setPriceCents(String(data.price_cents));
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
    setSaving(true);
    try {
      const { error } = await supabase
        .from('listings')
        .update({
          title: title.trim(),
          description: description.trim(),
          price_cents: parseInt(priceCents, 10) || 0,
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
    return <Screen><LoadingState message={t('common.loading')} /></Screen>;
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
      <ThemedView style={styles.container}>
        <ThemedTextInput label={t('publish.titleLabel')} value={title} onChangeText={setTitle} />
        <ThemedTextInput label={t('publish.descriptionLabel')} value={description} onChangeText={setDescription} multiline numberOfLines={4} />
        <ThemedTextInput label={t('publish.priceLabel')} value={priceCents} onChangeText={setPriceCents} keyboardType="numeric" />
        <ThemedText variant="label">{t('listing.status.label')}</ThemedText>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={styles.select}>
          {statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <ThemedText variant="label">{t('publish.conditionLabel')}</ThemedText>
        <select value={condition || ''} onChange={(e) => setCondition(e.target.value || null)} style={styles.select}>
          <option value="">{t('publish.conditionPlaceholder')}</option>
          {conditionOptions.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <ThemedView style={styles.checkboxRow}>
          <input type="checkbox" checked={isNegotiable} onChange={(e) => setIsNegotiable(e.target.checked)} />
          <ThemedText>{t('publish.negotiableLabel')}</ThemedText>
        </ThemedView>
        <ThemedButton title={saving ? t('common.loading') : t('common.save')} onPress={handleSave} disabled={saving} fullWidth />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three, paddingTop: Spacing.two },
  select: { padding: 10, borderWidth: 1, borderRadius: 8 },
  checkboxRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
});

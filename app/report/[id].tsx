import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { Spacing } from '@/constants/theme';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';

export default function ReportScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);

  const reasons = [
    { value: 'spam' },
    { value: 'scam' },
    { value: 'inappropriate' },
    { value: 'harassment' },
    { value: 'other' },
  ];

  const handleSubmit = async () => {
    if (!supabase || !user || !id) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('reports').insert({
        reporter_id: user.id,
        listing_id: id,
        reason,
        details: details.trim() || null,
      });
      if (error) throw error;
      Alert.alert(t('common.success'), t('listing.reported'));
      router.back();
    } catch {
      Alert.alert(t('common.error'), t('report.submitError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t('listing.report')}>
      <ThemedView style={styles.container}>
        <ThemedText variant="label">{t('report.reason')}</ThemedText>
        <ThemedSelect
          value={reason}
          onChange={setReason}
          options={reasons.map((r) => ({ value: r.value, label: t(`report.reasons.${r.value}`) }))}
        />
        <ThemedTextInput
          label={t('report.details')}
          placeholder={t('report.detailsPlaceholder')}
          value={details}
          onChangeText={setDetails}
          multiline
          numberOfLines={4}
        />
        <ThemedButton
          title={loading ? t('common.loading') : t('listing.report')}
          onPress={handleSubmit}
          disabled={loading}
          fullWidth
        />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three, paddingTop: Spacing.two },
});

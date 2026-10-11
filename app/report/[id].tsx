import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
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
    { value: 'spam', label: 'Spam' },
    { value: 'scam', label: 'Scam' },
    { value: 'inappropriate', label: 'Inappropriate' },
    { value: 'harassment', label: 'Harassment' },
    { value: 'other', label: 'Other' },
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
      Alert.alert(t('common.success'), t('listing.reported') || 'Reported');
      router.back();
    } catch (err) {
      Alert.alert(t('common.error'), String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t('listing.report') || 'Report'}>
      <ThemedView style={styles.container}>
        <ThemedText variant="label">{t('report.reason') || 'Reason'}</ThemedText>
        <select value={reason} onChange={(e) => setReason(e.target.value)} style={styles.select}>
          {reasons.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <ThemedTextInput
          label={t('report.details') || 'Details'}
          placeholder={t('report.detailsPlaceholder') || 'Additional info...'}
          value={details}
          onChangeText={setDetails}
          multiline
          numberOfLines={4}
        />
        <ThemedButton title={loading ? t('common.loading') : t('listing.report')} onPress={handleSubmit} disabled={loading} fullWidth />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three, paddingTop: Spacing.two },
  select: { padding: 10, borderWidth: 1, borderRadius: 8 },
});
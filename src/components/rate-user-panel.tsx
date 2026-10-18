import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { CharacterCount } from '@/components/character-count';
import { StarRating } from '@/components/star-rating';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { RATING_COMMENT_MAX, type SubmitRatingResult } from '@/lib/ratings';
import { radius, spacing, useTheme } from '@/theme/tokens';

export type RatePanelState = 'not-yet' | 'available' | 'rated';

type RateUserPanelProps = {
  /** Name of the person being rated. */
  name: string;
  state: RatePanelState;
  onSubmit: (rating: number, comment: string) => Promise<SubmitRatingResult>;
};

/**
 * Rating entry point inside a chat: a hint until both people wrote, then a
 * "Rate <name>" button that opens stars + optional comment, then a thank-you.
 */
export function RateUserPanel({ name, state, onSubmit }: RateUserPanelProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (state === 'not-yet') {
    return (
      <View style={styles.hint}>
        <Ionicons name="star-outline" size={14} color={colors.textSecondary} />
        <ThemedText variant="caption" style={styles.hintText}>
          {t('ratings.notYet', { name })}
        </ThemedText>
      </View>
    );
  }

  if (state === 'rated' || done) {
    return (
      <View style={styles.hint} accessibilityLiveRegion="polite">
        <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
        <ThemedText variant="caption" style={styles.hintText}>
          {done ? t('ratings.thankYou') : t('ratings.alreadyRated')}
        </ThemedText>
      </View>
    );
  }

  if (!open) {
    return (
      <ThemedButton
        title={t('ratings.rateName', { name })}
        onPress={() => setOpen(true)}
        variant="outline"
        icon={<Ionicons name="star-outline" size={18} color={colors.primary} />}
      />
    );
  }

  const send = async () => {
    if (rating < 1) {
      setMessage(t('ratings.chooseStars'));
      return;
    }
    setSending(true);
    setMessage(null);
    const result = await onSubmit(rating, comment);
    setSending(false);
    if (result === 'ok') setDone(true);
    else setMessage(result === 'already-rated' ? t('ratings.alreadyRated') : t('ratings.error'));
  };

  return (
    <View
      style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}
      testID="rate-user-panel"
    >
      <ThemedText variant="label">{t('ratings.rateName', { name })}</ThemedText>
      <StarRating rating={rating} size={30} onChange={setRating} />
      <ThemedTextInput
        label={t('ratings.comment')}
        placeholder={t('ratings.commentPlaceholder')}
        value={comment}
        onChangeText={setComment}
        maxLength={RATING_COMMENT_MAX}
        multiline
        numberOfLines={3}
        style={styles.comment}
      />
      <CharacterCount count={comment.length} max={RATING_COMMENT_MAX} />
      {message ? (
        <ThemedText
          variant="bodySmall"
          accessibilityLiveRegion="polite"
          style={{ color: colors.error }}
        >
          {message}
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        <View style={styles.action}>
          <ThemedButton
            title={t('common.cancel')}
            onPress={() => setOpen(false)}
            variant="outline"
            fullWidth
          />
        </View>
        <View style={styles.action}>
          <ThemedButton
            title={sending ? t('common.loading') : t('ratings.submit')}
            onPress={() => void send()}
            disabled={sending}
            fullWidth
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
    paddingVertical: spacing.one,
  },
  hintText: { flexShrink: 1 },
  panel: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.three, gap: spacing.two },
  comment: { minHeight: 80, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.two },
  action: { flexGrow: 1, flexBasis: 120 },
});

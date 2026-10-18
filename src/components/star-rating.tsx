import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { spacing, useTheme } from '@/theme/tokens';

const MAX_STARS = 5;
/** Minimum touch target for each star when interactive. */
const TOUCH_SIZE = 44;

type StarRatingProps = {
  /** Selected/shown rating, 0–5. */
  rating: number;
  size?: number;
  /** When set, stars are buttons that choose a rating. */
  onChange?: (rating: number) => void;
};

/** Five stars: a read-only display, or a picker when `onChange` is given. */
export function StarRating({ rating, size = 20, onChange }: StarRatingProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const stars = Array.from({ length: MAX_STARS }, (_, index) => index + 1);

  if (!onChange) {
    return (
      <View
        style={styles.row}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('ratings.starLabel', { count: rating })}
      >
        {stars.map((star) => (
          <Ionicons
            key={star}
            name={star <= rating ? 'star' : 'star-outline'}
            size={size}
            color={star <= rating ? colors.highlight : colors.textSecondary}
          />
        ))}
      </View>
    );
  }

  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {stars.map((star) => {
        const filled = star <= rating;
        return (
          <Pressable
            key={star}
            onPress={() => onChange(star)}
            accessibilityRole="radio"
            accessibilityLabel={t('ratings.starLabel', { count: star })}
            accessibilityState={{ checked: star === rating }}
            testID={`star-${star}`}
            style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
          >
            <Ionicons
              name={filled ? 'star' : 'star-outline'}
              size={size}
              color={filled ? colors.highlight : colors.textSecondary}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.half },
  touch: {
    minWidth: TOUCH_SIZE,
    minHeight: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
});

import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors, Spacing } from '@/constants/theme';

type StarRatingProps = {
  rating?: number;
  max?: number;
  size?: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
  showCount?: boolean;
  count?: number;
  avg?: number;
};

export function StarRating({
  rating = 0,
  max = 5,
  size = 20,
  interactive = false,
  onChange,
  showCount = false,
  count = 0,
  avg = 0,
}: StarRatingProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const filledColor = theme.highlight;
  const emptyColor = theme.textSecondary;

  return (
    <View style={styles.container}>
      <View style={styles.stars}>
        {Array.from({ length: max }).map((_, i) => {
          const starNumber = i + 1;
          const isFilled = starNumber <= rating;
          return (
            <Pressable
              key={i}
              disabled={!interactive}
              onPress={() => interactive && onChange?.(starNumber)}
              accessibilityRole="button"
              accessibilityLabel={`${starNumber} ${starNumber === 1 ? 'star' : 'stars'}`}
              style={styles.star}
            >
              <Ionicons
                name={isFilled ? 'star' : 'star-outline'}
                size={size}
                color={isFilled ? filledColor : emptyColor}
              />
            </Pressable>
          );
        })}
      </View>
      {showCount && (
        <ThemedText variant="muted" style={styles.count}>
          {avg > 0 ? `${avg.toFixed(1)}/5 (${count})` : `(${count})`}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  stars: {
    flexDirection: 'row',
    gap: Spacing.half,
  },
  star: {
    padding: 2,
  },
  count: {
    fontSize: 12,
  },
});

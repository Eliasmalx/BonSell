import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, radius, spacing, typeScale, useTheme } from '@/theme/tokens';

const TILE_SIZE = 104;
const REMOVE_SIZE = 28;

type PhotoPickerProps = {
  /** Local photo uris; the first one is the cover. */
  images: readonly string[];
  max: number;
  /** Photos are being picked and compressed. */
  adding: boolean;
  disabled?: boolean;
  onAdd: () => void;
  onRemove: (uri: string) => void;
  onMakeCover: (uri: string) => void;
};

/** Listing photos: a "Cover" badge on the first one, tap another to make it the cover. */
export function PhotoPicker({
  images,
  max,
  adding,
  disabled = false,
  onAdd,
  onRemove,
  onMakeCover,
}: PhotoPickerProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.grid}>
      {images.map((uri, index) => {
        const isCover = index === 0;
        return (
          <View key={uri} style={styles.tile}>
            <Pressable
              onPress={isCover ? undefined : () => onMakeCover(uri)}
              disabled={isCover || disabled}
              accessibilityRole={isCover ? 'image' : 'button'}
              accessibilityLabel={
                isCover
                  ? t('publish.photoCover', { index: index + 1 })
                  : t('publish.makeCover', { index: index + 1 })
              }
              style={({ pressed }) => [
                styles.photoFrame,
                { borderColor: isCover ? colors.primary : colors.border },
                pressed && styles.pressed,
              ]}
            >
              <Image source={{ uri }} style={styles.photo} resizeMode="cover" />
              {isCover ? (
                <View style={[styles.coverBadge, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.coverText, { color: colors.primaryContrast }]}>
                    {t('publish.cover')}
                  </Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => onRemove(uri)}
              disabled={disabled}
              // 28px circle, 44px touch target.
              hitSlop={(44 - REMOVE_SIZE) / 2}
              accessibilityRole="button"
              accessibilityLabel={t('publish.removePhoto', { index: index + 1 })}
              style={({ pressed }) => [
                styles.remove,
                { backgroundColor: colors.text },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="close" size={18} color={colors.background} />
            </Pressable>
          </View>
        );
      })}
      {images.length < max ? (
        <Pressable
          onPress={onAdd}
          disabled={adding || disabled}
          accessibilityRole="button"
          accessibilityLabel={t('publish.addPhotos')}
          accessibilityState={{ busy: adding, disabled: adding || disabled }}
          style={({ pressed }) => [
            styles.tile,
            styles.add,
            { borderColor: colors.primary, backgroundColor: colors.primarySoft },
            pressed && styles.pressed,
          ]}
        >
          {adding ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Ionicons name="camera-outline" size={26} color={colors.primary} />
              <Text style={[styles.addText, { color: colors.onPrimarySoft }]}>
                {t('publish.addPhotos')}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.two },
  tile: { width: TILE_SIZE, height: TILE_SIZE },
  photoFrame: {
    width: '100%',
    height: '100%',
    borderRadius: radius.md,
    borderWidth: 2,
    overflow: 'hidden',
  },
  photo: { width: '100%', height: '100%' },
  coverBadge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: spacing.half,
    alignItems: 'center',
  },
  coverText: {
    ...typeScale.caption,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    lineHeight: 16,
  },
  remove: {
    position: 'absolute',
    top: spacing.one,
    right: spacing.one,
    width: REMOVE_SIZE,
    height: REMOVE_SIZE,
    borderRadius: REMOVE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.one,
    padding: spacing.one,
  },
  addText: { ...typeScale.caption, fontFamily: fontFamily.semibold, textAlign: 'center' },
  pressed: { opacity: 0.8 },
});

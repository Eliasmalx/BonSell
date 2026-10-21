import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import { FullscreenImageViewer } from '@/components/fullscreen-image-viewer';
import { ThemedText } from '@/components/themed-text';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { ListingImagePlaceholder } from '@/components/listing-image-placeholder';
import { radius, spacing, useTheme } from '@/theme/tokens';

type ListingGalleryProps = {
  images: string[];
  title: string;
  /** Caps the 4:3 photo area so the price and title stay in view. */
  maxHeight?: number;
};

function GalleryImage({
  uri,
  title,
  thumbnail = false,
}: {
  uri?: string;
  title: string;
  thumbnail?: boolean;
}) {
  const { colors: theme } = useTheme();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(!uri);
  return (
    <View
      style={[
        styles.imageFrame,
        { backgroundColor: theme.surface },
        thumbnail && styles.thumbnailFrame,
      ]}
    >
      {!loaded && !failed && <ActivityIndicator color={theme.primary} />}
      {failed ? (
        <ListingImagePlaceholder
          markSize={thumbnail ? 24 : 64}
          // Keep the frame's surface color: the gallery sits on the page background.
          style={[
            StyleSheet.absoluteFill,
            thumbnail ? styles.thumbnailImage : styles.image,
            { backgroundColor: theme.surface },
          ]}
        />
      ) : (
        <Image
          source={{ uri }}
          style={[StyleSheet.absoluteFill, thumbnail ? styles.thumbnailImage : styles.image]}
          contentFit={thumbnail ? 'cover' : 'contain'}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setFailed(true);
            setLoaded(true);
          }}
          accessibilityLabel={title}
        />
      )}
    </View>
  );
}

export function ListingGallery({ images, title, maxHeight }: ListingGalleryProps) {
  const { t } = useTranslation();
  const { isDesktop } = useResponsiveLayout();
  const { colors: theme } = useTheme();
  const [index, setIndex] = useState(0);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [galleryWidth, setGalleryWidth] = useState(0);
  const [galleryHeight, setGalleryHeight] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const galleryImages = images.length > 0 ? images : [undefined];
  const goTo = (nextIndex: number) => {
    const targetIndex = Math.max(0, Math.min(nextIndex, galleryImages.length - 1));
    setIndex(targetIndex);
    if (galleryWidth > 0)
      scrollRef.current?.scrollTo({ x: targetIndex * galleryWidth, animated: true });
  };

  return (
    <View style={styles.wrapper}>
      <View
        style={[styles.gallery, { backgroundColor: theme.surface, maxHeight }]}
        onLayout={(event) => {
          setGalleryWidth(event.nativeEvent.layout.width);
          setGalleryHeight(event.nativeEvent.layout.height);
        }}
      >
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(event) =>
            goTo(
              Math.round(
                event.nativeEvent.contentOffset.x /
                  Math.max(1, event.nativeEvent.layoutMeasurement.width),
              ),
            )
          }
          contentContainerStyle={styles.scrollContent}
        >
          {galleryImages.map((uri, imageIndex) => (
            <Pressable
              key={`${uri ?? 'placeholder'}-${imageIndex}`}
              style={[styles.page, { width: galleryWidth || 1, height: galleryHeight || 1 }]}
              onPress={() => setViewerVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={t('listing.openGallery')}
            >
              {/* Only once the page has its real size: expo-image decodes to the view's
                  size on Android, so a photo mounted at 1x1 stays blurry when it grows. */}
              {galleryWidth > 0 ? <GalleryImage uri={uri} title={title} /> : null}
            </Pressable>
          ))}
        </ScrollView>
        {galleryImages.length > 1 && Platform.OS === 'web' && (
          <>
            {index > 0 && (
              <Pressable
                onPress={() => goTo(index - 1)}
                style={[styles.arrow, styles.leftArrow, { backgroundColor: theme.primary }]}
                accessibilityRole="button"
                accessibilityLabel={t('common.previous')}
              >
                <Ionicons name="chevron-back" size={24} color={theme.primaryContrast} />
              </Pressable>
            )}
            {index < galleryImages.length - 1 && (
              <Pressable
                onPress={() => goTo(index + 1)}
                style={[styles.arrow, styles.rightArrow, { backgroundColor: theme.primary }]}
                accessibilityRole="button"
                accessibilityLabel={t('common.next')}
              >
                <Ionicons name="chevron-forward" size={24} color={theme.primaryContrast} />
              </Pressable>
            )}
          </>
        )}
        {galleryImages.length > 1 && (
          <ThemedText
            style={[
              styles.counter,
              { backgroundColor: theme.primary, color: theme.primaryContrast },
            ]}
          >{`${index + 1}/${galleryImages.length}`}</ThemedText>
        )}
      </View>
      {isDesktop && galleryImages.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbnails}
        >
          {galleryImages.map((uri, imageIndex) => (
            <Pressable
              key={`thumb-${imageIndex}`}
              onPress={() => goTo(imageIndex)}
              style={[styles.thumbnail, imageIndex === index && { borderColor: theme.primary }]}
              accessibilityRole="button"
              accessibilityLabel={t('listing.thumbnailN', { number: imageIndex + 1 })}
            >
              <GalleryImage uri={uri} title={title} thumbnail />
            </Pressable>
          ))}
        </ScrollView>
      )}
      <FullscreenImageViewer
        images={images}
        index={Math.min(index, Math.max(0, images.length - 1))}
        visible={viewerVisible && images.length > 0}
        title={title}
        closeLabel={t('common.close')}
        previousLabel={t('common.previous')}
        nextLabel={t('common.next')}
        onClose={() => setViewerVisible(false)}
        onPrevious={() => goTo(index - 1)}
        onNext={() => goTo(index + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%', gap: spacing.two },
  gallery: { width: '100%', aspectRatio: 4 / 3, overflow: 'hidden', borderRadius: radius.md },
  scrollContent: { flexGrow: 1 },
  page: {},
  imageFrame: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  counter: {
    position: 'absolute',
    bottom: spacing.two,
    alignSelf: 'center',
    paddingHorizontal: spacing.two,
    paddingVertical: spacing.one,
    borderRadius: radius.pill,
  },
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftArrow: { left: spacing.two },
  rightArrow: { right: spacing.two },
  thumbnails: { gap: spacing.two, paddingHorizontal: spacing.one },
  thumbnail: {
    width: 88,
    height: 66,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  thumbnailFrame: { width: '100%', height: '100%' },
  thumbnailImage: { width: '100%', height: '100%' },
});

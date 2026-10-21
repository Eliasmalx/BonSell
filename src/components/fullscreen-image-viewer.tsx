import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, typeScale, useTheme } from '@/theme/tokens';
import { ListingImagePlaceholder } from '@/components/listing-image-placeholder';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

type FullscreenImageViewerProps = {
  images: string[];
  index: number;
  visible: boolean;
  title: string;
  closeLabel: string;
  previousLabel: string;
  nextLabel: string;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
};

export function FullscreenImageViewer({
  images,
  index,
  visible,
  title,
  closeLabel,
  previousLabel,
  nextLabel,
  onClose,
  onPrevious,
  onNext,
}: FullscreenImageViewerProps) {
  const { colors: theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<React.ElementRef<typeof Pressable>>(null);
  const previousRef = useRef<React.ElementRef<typeof Pressable>>(null);
  const nextRef = useRef<React.ElementRef<typeof Pressable>>(null);
  const [failedIndex, setFailedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const previousActive = document.activeElement as HTMLElement | null;
    const focusable = () =>
      [closeRef.current, previousRef.current, nextRef.current]
        .map((ref) => ref as unknown as HTMLElement | null)
        .filter((ref): ref is HTMLElement => ref !== null);
    const focusClose = () => focusable()[0]?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft' && index > 0) onPrevious();
      if (event.key === 'ArrowRight' && index < images.length - 1) onNext();
      if (event.key !== 'Tab') return;
      const elements = focusable();
      if (elements.length === 0) return;
      const current = elements.indexOf(document.activeElement as HTMLElement);
      const nextIndex = event.shiftKey
        ? (current - 1 + elements.length) % elements.length
        : (current + 1) % elements.length;
      event.preventDefault();
      elements[nextIndex].focus();
    };
    document.addEventListener('keydown', handleKeyDown);
    requestAnimationFrame(focusClose);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousActive?.focus();
    };
  }, [images.length, index, onClose, onNext, onPrevious, visible]);

  const image = images[index];
  const canGoPrevious = index > 0;
  const canGoNext = index < images.length - 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <View
        style={[styles.overlay, { backgroundColor: theme.background }]}
        accessibilityViewIsModal
      >
        {/* Icons instead of "×"/"‹"/"›" glyphs: font glyphs sit off-center in round buttons. */}
        <Pressable
          ref={closeRef}
          onPress={onClose}
          style={[
            styles.closeButton,
            {
              top: insets.top + spacing.three,
              right: insets.right + spacing.three,
              backgroundColor: theme.primarySoft,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
        >
          <Ionicons name="close" size={26} color={theme.text} />
        </Pressable>
        <View style={styles.imageFrame}>
          {failedIndex === index || !image ? (
            <ListingImagePlaceholder markSize={96} style={styles.image} />
          ) : (
            <Image
              source={{ uri: image }}
              style={styles.image}
              resizeMode="contain"
              onError={() => setFailedIndex(index)}
              accessibilityLabel={title}
            />
          )}
        </View>
        {canGoPrevious && (
          <Pressable
            ref={previousRef}
            onPress={onPrevious}
            style={[styles.navButton, styles.leftButton, { backgroundColor: theme.primarySoft }]}
            accessibilityRole="button"
            accessibilityLabel={previousLabel}
          >
            <Ionicons name="chevron-back" size={26} color={theme.text} />
          </Pressable>
        )}
        {canGoNext && (
          <Pressable
            ref={nextRef}
            onPress={onNext}
            style={[styles.navButton, styles.rightButton, { backgroundColor: theme.primarySoft }]}
            accessibilityRole="button"
            accessibilityLabel={nextLabel}
          >
            <Ionicons name="chevron-forward" size={26} color={theme.text} />
          </Pressable>
        )}
        {images.length > 1 && (
          // Own background: the counter can overlap the photo.
          <Text
            style={[
              styles.counter,
              {
                bottom: insets.bottom + spacing.four,
                color: theme.text,
                backgroundColor: theme.primarySoft,
              },
            ]}
          >{`${index + 1}/${images.length}`}</Text>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageFrame: { width: '100%', height: '100%', padding: spacing.five },
  image: { width: '100%', height: '100%' },
  closeButton: {
    position: 'absolute',
    zIndex: 2,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButton: {
    position: 'absolute',
    top: '50%',
    width: 48,
    height: 48,
    marginTop: -24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftButton: { left: spacing.two },
  rightButton: { right: spacing.two },
  counter: {
    position: 'absolute',
    ...typeScale.body,
    paddingHorizontal: spacing.two,
    paddingVertical: spacing.one,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});

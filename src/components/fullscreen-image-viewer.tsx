import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { fontFamily } from '@/theme/tokens';
import { ListingImagePlaceholder } from '@/components/listing-image-placeholder';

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
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: theme.background }]} accessibilityViewIsModal>
        <Pressable ref={closeRef} onPress={onClose} style={[styles.closeButton, { backgroundColor: theme.primarySoft }]} accessibilityRole="button" accessibilityLabel={closeLabel}>
          <Text style={[styles.buttonText, { color: theme.text }]}>{'×'}</Text>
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
          <Pressable ref={previousRef} onPress={onPrevious} style={[styles.navButton, styles.leftButton, { backgroundColor: theme.primarySoft }]} accessibilityRole="button" accessibilityLabel={previousLabel}>
            <Text style={[styles.buttonText, { color: theme.text }]}>{'‹'}</Text>
          </Pressable>
        )}
        {canGoNext && (
          <Pressable ref={nextRef} onPress={onNext} style={[styles.navButton, styles.rightButton, { backgroundColor: theme.primarySoft }]} accessibilityRole="button" accessibilityLabel={nextLabel}>
            <Text style={[styles.buttonText, { color: theme.text }]}>{'›'}</Text>
          </Pressable>
        )}
        <Text style={[styles.counter, { color: theme.text }]}>{`${index + 1}/${images.length}`}</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageFrame: { width: '100%', height: '100%', padding: Spacing.five },
  image: { width: '100%', height: '100%' },
  closeButton: { position: 'absolute', top: Spacing.four, right: Spacing.four, zIndex: 2, width: 44, height: 44, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  navButton: { position: 'absolute', top: '50%', width: 48, height: 48, marginTop: -24, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  leftButton: { left: Spacing.two },
  rightButton: { right: Spacing.two },
  buttonText: { fontFamily: fontFamily.regular, fontSize: 34, lineHeight: 38 },
  counter: { position: 'absolute', bottom: Spacing.four, fontFamily: fontFamily.regular, fontSize: 16 },
});

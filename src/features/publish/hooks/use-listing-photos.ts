import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';

import { compressPhoto } from '@/lib/listing-photos';

export const MAX_IMAGES = 8;

/**
 * The listing's photos, in order (the first is the cover): picked from the
 * library and compressed on the device, which also strips EXIF data such as
 * the GPS location. `onCompressError` reports a photo that could not be read.
 */
export function useListingPhotos(onCompressError: () => void) {
  const [images, setImages] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);

  const add = useCallback(async () => {
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 1,
    });
    if (result.canceled || !result.assets) return;

    // Some pickers (web) ignore selectionLimit.
    const picked = result.assets.filter((asset) => asset.type === 'image').slice(0, remaining);
    setAdding(true);
    try {
      const compressed = await Promise.all(
        picked.map((asset) => compressPhoto(asset.uri, asset.width, asset.height)),
      );
      setImages((prev) => [...prev, ...compressed].slice(0, MAX_IMAGES));
    } catch {
      onCompressError();
    } finally {
      setAdding(false);
    }
  }, [images.length, onCompressError]);

  return {
    images,
    /** Replaces every photo (loading a draft, or emptying the form). */
    reset: setImages,
    adding,
    add: () => void add(),
    remove: useCallback((uri: string) => {
      setImages((prev) => prev.filter((image) => image !== uri));
    }, []),
    makeCover: useCallback((uri: string) => {
      setImages((prev) => [uri, ...prev.filter((image) => image !== uri)]);
    }, []),
  };
}

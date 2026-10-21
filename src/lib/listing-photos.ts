import * as ImageManipulator from 'expo-image-manipulator';

/** Longest edge of an uploaded photo (expo-react-native skill: ~1600 px, quality ~0.7). */
export const PHOTO_MAX_DIMENSION = 1600;
const PHOTO_QUALITY = 0.7;
/** Width of the copy shown on cards (2–4 columns at up to 3x pixel density). */
export const THUMB_WIDTH = 480;
const THUMB_QUALITY = 0.6;

type Resize = { resize: { width: number } | { height: number } };

/**
 * Resize that brings the longest edge down to `max`, keeping the aspect ratio.
 * None when the photo is already small enough (never upscale). Unknown sizes
 * (some web pickers report 0) are limited by width.
 */
export function longestEdgeResize(width: number, height: number, max: number): Resize[] {
  if (!width || !height) return [{ resize: { width: max } }];
  if (Math.max(width, height) <= max) return [];
  return [width >= height ? { resize: { width: max } } : { resize: { height: max } }];
}

/**
 * Photo as uploaded: at most 1600 px and re-encoded as JPEG, which also strips
 * EXIF data such as the GPS location. Returns a local uri.
 */
export async function compressPhoto(uri: string, width = 0, height = 0): Promise<string> {
  const image = await ImageManipulator.manipulateAsync(
    uri,
    longestEdgeResize(width, height, PHOTO_MAX_DIMENSION),
    { compress: PHOTO_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  );
  return image.uri;
}

/** Small JPEG copy of an already compressed photo, for cards. Returns a local uri. */
export async function makeThumbnail(uri: string): Promise<string> {
  const image = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: THUMB_WIDTH } }], {
    compress: THUMB_QUALITY,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  return image.uri;
}

/** Storage path of a photo's thumbnail: next to it, `<name>_thumb.jpg`. */
export function thumbPathFor(storagePath: string): string {
  return storagePath.replace(/\.jpg$/, '_thumb.jpg');
}

type ListingImageRow = { storage_path: string; sort_order: number };

/**
 * Storage paths of a listing's photos in display order (cover first). Nested
 * PostgREST selects return listing_images unordered, so sort by sort_order.
 */
export function orderedImagePaths(images: readonly ListingImageRow[] | null | undefined): string[] {
  return [...(images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((image) => image.storage_path);
}

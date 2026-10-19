import { orderedImagePaths } from '@/lib/listing-images';

describe('orderedImagePaths', () => {
  it('puts the cover (lowest sort_order) first', () => {
    expect(
      orderedImagePaths([
        { storage_path: 'c.jpg', sort_order: 2 },
        { storage_path: 'a.jpg', sort_order: 0 },
        { storage_path: 'b.jpg', sort_order: 1 },
      ]),
    ).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
  });

  it('handles listings without photos', () => {
    expect(orderedImagePaths(null)).toEqual([]);
    expect(orderedImagePaths([])).toEqual([]);
  });
});

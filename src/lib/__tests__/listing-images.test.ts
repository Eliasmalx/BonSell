import { coverImagePath, orderedImagePaths } from '@/lib/listing-images';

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

describe('coverImagePath', () => {
  it("uses the cover's thumbnail", () => {
    expect(
      coverImagePath([
        { storage_path: 'b.jpg', thumb_path: 'b_thumb.jpg', sort_order: 1 },
        { storage_path: 'a.jpg', thumb_path: 'a_thumb.jpg', sort_order: 0 },
      ]),
    ).toBe('a_thumb.jpg');
  });

  it('falls back to the photo when it has no thumbnail', () => {
    expect(coverImagePath([{ storage_path: 'a.jpg', thumb_path: null, sort_order: 0 }])).toBe(
      'a.jpg',
    );
  });

  it('has no cover without photos', () => {
    expect(coverImagePath(null)).toBeUndefined();
  });
});

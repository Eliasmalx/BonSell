import { Platform } from 'react-native';
import { ZodError } from 'zod';

import { fetchListingDraft, uploadJpeg } from '@/features/publish/api';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

const mockFileBytes = jest.fn();
const mockFileUris: string[] = [];
jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation((uri: string) => {
    mockFileUris.push(uri);
    return { arrayBuffer: () => mockFileBytes() };
  }),
}));
jest.mock('expo-image-manipulator', () => ({}));

describe('uploadJpeg', () => {
  const upload = jest.fn();
  const supabase = { storage: { from: jest.fn(() => ({ upload })) } };
  const originalFetch = global.fetch;
  const originalOS = Platform.OS;

  beforeEach(() => {
    upload.mockReset().mockResolvedValue({ error: null });
    mockFileBytes.mockReset();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    Platform.OS = originalOS;
  });

  it('reads the file natively and uploads the bytes typed as JPEG', async () => {
    Platform.OS = 'android';
    const bytes = new ArrayBuffer(4);
    mockFileBytes.mockResolvedValue(bytes);
    global.fetch = jest.fn() as never;

    await uploadJpeg(supabase as never, 'U1/L1/1_0.jpg', 'file:///cache/photo.jpg');

    expect(mockFileUris).toContain('file:///cache/photo.jpg');
    // fetch answers "File not found" for these uris on native.
    expect(global.fetch).not.toHaveBeenCalled();
    expect(supabase.storage.from).toHaveBeenCalledWith('listing-images');
    expect(upload).toHaveBeenCalledWith('U1/L1/1_0.jpg', bytes, {
      contentType: 'image/jpeg',
      upsert: false,
    });
  });

  it('reads blob urls with fetch on the web', async () => {
    Platform.OS = 'web';
    const bytes = new ArrayBuffer(4);
    global.fetch = jest.fn(async () => ({ ok: true, arrayBuffer: async () => bytes })) as never;
    await uploadJpeg(supabase as never, 'p.jpg', 'blob:http://localhost/1');
    expect(upload).toHaveBeenCalledWith('p.jpg', bytes, expect.anything());
  });

  it('refuses to upload an error page instead of the photo', async () => {
    Platform.OS = 'web';
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 404,
      arrayBuffer: async () => new ArrayBuffer(14),
    })) as never;
    await expect(uploadJpeg(supabase as never, 'p.jpg', 'blob:x')).rejects.toThrow('404');
    expect(upload).not.toHaveBeenCalled();
  });

  it('refuses to upload an empty file', async () => {
    Platform.OS = 'ios';
    mockFileBytes.mockResolvedValue(new ArrayBuffer(0));
    await expect(uploadJpeg(supabase as never, 'p.jpg', 'file:///x.jpg')).rejects.toThrow(
      'Empty photo file',
    );
    expect(upload).not.toHaveBeenCalled();
  });

  it('throws the storage error', async () => {
    Platform.OS = 'ios';
    mockFileBytes.mockResolvedValue(new ArrayBuffer(1));
    const error = new Error('mime type text/plain is not supported');
    upload.mockResolvedValue({ error });
    await expect(uploadJpeg(supabase as never, 'p.jpg', 'file:///x.jpg')).rejects.toBe(error);
  });
});

describe('fetchListingDraft', () => {
  const listing = {
    title: 'Kayak',
    description: null,
    price_cents: 12550,
    condition: 'good',
    is_negotiable: true,
    category_id: 3,
    area_id: 2,
    listing_images: [
      { storage_path: 'u1/l1/b.jpg', thumb_path: null, sort_order: 1 },
      { storage_path: 'u1/l1/a.jpg', thumb_path: 'u1/l1/a_thumb.jpg', sort_order: 0 },
    ],
  };

  it('turns the listing into form values and photo urls mapped to their files', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: listing });
    const draft = await fetchListingDraft(fake.client as never, 'l1', 'u1');
    expect(draft?.values).toEqual({
      title: 'Kayak',
      description: '',
      price: '125.50',
      categoryId: '3',
      areaId: '2',
      condition: 'good',
      isNegotiable: true,
    });
    expect(draft?.images).toEqual(['https://cdn.test/u1/l1/a.jpg', 'https://cdn.test/u1/l1/b.jpg']);
    expect(draft?.resume).toEqual({
      listingId: 'l1',
      uploaded: {
        'https://cdn.test/u1/l1/a.jpg': 'u1/l1/a.jpg',
        'https://cdn.test/u1/l1/b.jpg': 'u1/l1/b.jpg',
      },
      thumbs: { 'u1/l1/a.jpg': 'u1/l1/a_thumb.jpg' },
    });
  });

  it('returns null for a listing the user cannot edit', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: null });
    await expect(fetchListingDraft(fake.client as never, 'l1', 'u1')).resolves.toBeNull();
  });

  it('refuses a listing that does not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: { ...listing, category_id: 'cars' } });
    await expect(fetchListingDraft(fake.client as never, 'l1', 'u1')).rejects.toBeInstanceOf(
      ZodError,
    );
  });
});

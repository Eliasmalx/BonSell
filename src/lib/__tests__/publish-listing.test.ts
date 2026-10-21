import { Platform } from 'react-native';

import {
  publishListing,
  uploadJpeg,
  type ListingFields,
  type PublishApi,
  type PublishProgress,
} from '@/lib/publish-listing';

const mockFileBytes = jest.fn();
const mockFileUris: string[] = [];
jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation((uri: string) => {
    mockFileUris.push(uri);
    return { arrayBuffer: () => mockFileBytes() };
  }),
}));
jest.mock('expo-image-manipulator', () => ({}));

const fields: ListingFields = {
  category_id: 2,
  area_id: 1,
  title: 'Reliable compact car',
  description: '',
  price_cents: 375000,
  condition: 'good',
  is_negotiable: true,
};

/** In-memory PublishApi that records calls and can fail an upload once. */
function fakeApi({
  failUploadOf,
  failThumbnails = false,
}: { failUploadOf?: string; failThumbnails?: boolean } = {}) {
  const calls: string[] = [];
  let failing = failUploadOf;
  const state = {
    status: null as string | null,
    images: [] as string[],
    thumbs: {} as Readonly<Record<string, string>>,
    uploads: [] as string[],
  };
  const api: PublishApi = {
    createListing: jest.fn(async () => {
      calls.push('create');
      state.status = 'paused';
      return 'L1';
    }),
    updateListing: jest.fn(async () => {
      calls.push('update');
    }),
    uploadImage: jest.fn(async (path: string, uri: string) => {
      if (uri === failing) {
        failing = undefined;
        throw new Error('network');
      }
      calls.push(`upload ${uri}`);
      state.uploads.push(path);
    }),
    uploadThumbnail: jest.fn(async (path: string) => {
      if (failThumbnails) throw new Error('manipulator');
      state.uploads.push(path);
    }),
    setImages: jest.fn(async (_id: string, paths: string[], thumbs) => {
      calls.push('setImages');
      state.images = paths;
      state.thumbs = thumbs;
    }),
    activate: jest.fn(async () => {
      calls.push('activate');
      state.status = 'active';
    }),
    removeFiles: jest.fn(async (paths: string[]) => {
      calls.push(`remove ${paths.join(',')}`);
    }),
  };
  return { api, calls, state };
}

const input = (images: string[]) => ({ userId: 'U1', fields, images });

describe('publishListing thumbnails', () => {
  it('uploads a thumbnail next to each photo and saves it with the rows', async () => {
    const { api, state } = fakeApi();
    await publishListing(api, input(['a']));
    const [photo] = state.images;
    expect(api.uploadThumbnail).toHaveBeenCalledWith(photo.replace(/\.jpg$/, '_thumb.jpg'), 'a');
    expect(state.thumbs).toEqual({ [photo]: photo.replace(/\.jpg$/, '_thumb.jpg') });
  });

  it('still publishes, without thumbnails, when making them fails', async () => {
    const { api, state } = fakeApi({ failThumbnails: true });
    const result = await publishListing(api, input(['a', 'b']));
    expect(result.ok).toBe(true);
    expect(state.images).toHaveLength(2);
    expect(state.thumbs).toEqual({});
  });

  it('keeps the thumbnails of a failed attempt for the retry', async () => {
    const { api, state } = fakeApi({ failUploadOf: 'b' });
    const first = await publishListing(api, input(['a', 'b']));
    if (first.ok) throw new Error('expected a failure');
    expect(Object.keys(first.resume.thumbs)).toEqual([first.resume.uploaded.a]);
    await publishListing(api, input(['a', 'b']), first.resume);
    expect(Object.keys(state.thumbs)).toHaveLength(2);
  });
});

describe('publishListing', () => {
  it('creates hidden, uploads in order, then activates', async () => {
    const { api, calls, state } = fakeApi();
    const progress: PublishProgress[] = [];
    const result = await publishListing(api, input(['a', 'b']), undefined, (p) => progress.push(p));

    expect(result).toEqual({ ok: true, listingId: 'L1' });
    expect(calls).toEqual(['create', 'upload a', 'upload b', 'setImages', 'activate']);
    expect(api.createListing).toHaveBeenCalledWith('U1', fields);
    expect(state.status).toBe('active');
    expect(state.images).toHaveLength(2);
    expect(state.images[0]).toMatch(/^U1\/L1\/\d+_0\.jpg$/);
    expect(progress).toEqual([
      { step: 'listing' },
      { step: 'photos', done: 0, total: 2 },
      { step: 'photos', done: 1, total: 2 },
      { step: 'photos', done: 2, total: 2 },
      { step: 'activating' },
    ]);
  });

  it('works without photos', async () => {
    const { api, calls } = fakeApi();
    const result = await publishListing(api, input([]));
    expect(result.ok).toBe(true);
    expect(calls).toEqual(['create', 'setImages', 'activate']);
  });

  it('leaves the listing hidden when an upload fails and reports what was done', async () => {
    const { api, state } = fakeApi({ failUploadOf: 'b' });
    const result = await publishListing(api, input(['a', 'b', 'c']));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(state.status).toBe('paused');
    expect(api.activate).not.toHaveBeenCalled();
    expect(result.resume.listingId).toBe('L1');
    expect(Object.keys(result.resume.uploaded)).toEqual(['a']);
  });

  it('retries without creating a second listing or re-uploading', async () => {
    const { api, calls, state } = fakeApi({ failUploadOf: 'b' });
    const first = await publishListing(api, input(['a', 'b', 'c']));
    if (first.ok) throw new Error('expected a failure');
    calls.length = 0;

    const second = await publishListing(api, input(['a', 'b', 'c']), first.resume);

    expect(second).toEqual({ ok: true, listingId: 'L1' });
    expect(api.createListing).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(['update', 'upload b', 'upload c', 'setImages', 'activate']);
    expect(state.images.map((path) => path.endsWith('_0.jpg'))).toEqual([true, false, false]);
    expect(state.status).toBe('active');
  });

  it('follows photos removed or reordered between attempts', async () => {
    const { api, state } = fakeApi({ failUploadOf: 'c' });
    const first = await publishListing(api, input(['a', 'b', 'c']));
    if (first.ok) throw new Error('expected a failure');
    const uploadedA = first.resume.uploaded.a;
    const uploadedB = first.resume.uploaded.b;

    // "b" became the cover and "a" was removed.
    const second = await publishListing(api, input(['b', 'c']), first.resume);

    expect(second.ok).toBe(true);
    expect(state.images[0]).toBe(uploadedB);
    expect(state.images).not.toContain(uploadedA);
    expect(state.images).toHaveLength(2);
  });

  it('reports a failure to create the listing with nothing to resume', async () => {
    const { api } = fakeApi();
    (api.createListing as jest.Mock).mockRejectedValueOnce(new Error('rls'));
    const result = await publishListing(api, input(['a']));
    expect(result).toMatchObject({ ok: false, resume: { listingId: null, uploaded: {} } });
    expect(api.uploadImage).not.toHaveBeenCalled();
  });
});

describe('cleanup and editing', () => {
  it('deletes the file of a photo removed after a failed attempt', async () => {
    const { api } = fakeApi({ failUploadOf: 'c' });
    const first = await publishListing(api, input(['a', 'b', 'c']));
    if (first.ok) throw new Error('expected a failure');
    await publishListing(api, input(['b', 'c']), first.resume);
    // The photo and its thumbnail.
    expect(api.removeFiles).toHaveBeenCalledWith([
      first.resume.uploaded.a,
      first.resume.thumbs[first.resume.uploaded.a],
    ]);
  });

  it('edits without re-uploading existing photos or changing the status', async () => {
    const { api, calls, state } = fakeApi();
    // Existing photos: public url -> storage path.
    const resume = {
      listingId: 'L9',
      uploaded: { 'https/a': 'U1/L9/a.jpg', 'https/b': 'U1/L9/b.jpg' },
      thumbs: { 'U1/L9/a.jpg': 'U1/L9/a_thumb.jpg' },
    };
    const result = await publishListing(api, input(['https/b', 'new-local']), resume, undefined, {
      activate: false,
    });

    expect(result).toEqual({ ok: true, listingId: 'L9' });
    expect(api.createListing).not.toHaveBeenCalled();
    expect(api.activate).not.toHaveBeenCalled();
    expect(calls).toEqual([
      'update',
      'upload new-local',
      'setImages',
      'remove U1/L9/a.jpg,U1/L9/a_thumb.jpg',
    ]);
    expect(state.images[0]).toBe('U1/L9/b.jpg');
    expect(state.images[1]).toMatch(/^U1\/L9\/\d+_1\.jpg$/);
  });

  it('still succeeds when deleting old files fails', async () => {
    const { api } = fakeApi();
    (api.removeFiles as jest.Mock).mockRejectedValueOnce(new Error('storage'));
    const resume = { listingId: 'L9', uploaded: { 'https/a': 'U1/L9/a.jpg' }, thumbs: {} };
    const result = await publishListing(api, input([]), resume, undefined, { activate: false });
    expect(result.ok).toBe(true);
  });
});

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

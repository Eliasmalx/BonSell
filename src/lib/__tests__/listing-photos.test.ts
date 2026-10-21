import { longestEdgeResize, thumbPathFor } from '@/lib/listing-photos';

jest.mock('expo-image-manipulator', () => ({}));

describe('longestEdgeResize', () => {
  it('limits the width of a landscape photo', () => {
    expect(longestEdgeResize(4000, 3000, 1600)).toEqual([{ resize: { width: 1600 } }]);
  });

  it('limits the height of a portrait photo', () => {
    expect(longestEdgeResize(3000, 4000, 1600)).toEqual([{ resize: { height: 1600 } }]);
  });

  it('never upscales a small photo', () => {
    expect(longestEdgeResize(1200, 900, 1600)).toEqual([]);
    expect(longestEdgeResize(1600, 1600, 1600)).toEqual([]);
  });

  it('limits the width when the size is unknown', () => {
    expect(longestEdgeResize(0, 0, 1600)).toEqual([{ resize: { width: 1600 } }]);
  });
});

describe('thumbPathFor', () => {
  it('puts the thumbnail next to the photo', () => {
    expect(thumbPathFor('U1/L1/170_0.jpg')).toBe('U1/L1/170_0_thumb.jpg');
  });
});

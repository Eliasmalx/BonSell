import { resolveFontStyle } from '@/components/themed-text';
import { fontFamily, fontFamilyForWeight } from '@/theme/tokens';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('brand typography', () => {
  it('maps font weights to Plus Jakarta Sans families', () => {
    expect(fontFamilyForWeight('400')).toBe(fontFamily.regular);
    expect(fontFamilyForWeight('600')).toBe(fontFamily.semibold);
    expect(fontFamilyForWeight('bold')).toBe(fontFamily.bold);
    expect(fontFamilyForWeight(800)).toBe(fontFamily.extrabold);
    expect(fontFamilyForWeight(undefined)).toBe(fontFamily.regular);
  });

  it('replaces a fontWeight override with the matching family', () => {
    expect(resolveFontStyle({ fontSize: 48, fontWeight: '600' })).toEqual({
      fontSize: 48,
      fontFamily: fontFamily.semibold,
    });
  });

  it('keeps an explicit fontFamily and leaves styles without weight untouched', () => {
    expect(resolveFontStyle({ fontFamily: fontFamily.bold, fontWeight: '400' })).toEqual({
      fontFamily: fontFamily.bold,
    });
    expect(resolveFontStyle({ fontSize: 12 })).toEqual({ fontSize: 12 });
    expect(resolveFontStyle(undefined)).toBeUndefined();
  });
});

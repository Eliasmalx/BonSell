import { getHomeGrid } from '@/lib/home-grid';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('getHomeGrid', () => {
  it.each([
    [360, 'mobile', 16, 2, 16],
    [768, 'tablet', 24, 3, 16],
    [1024, 'tablet', 24, 3, 16],
    [1100, 'desktop', 32, 3, 24],
    [1440, 'desktop', 32, 4, 24],
  ] as const)(
    'at %ipx (%s) uses %i px padding, %i columns and a %i px gap',
    (width, mode, padding, columns, gap) => {
      const grid = getHomeGrid(width, mode, padding, 1200);
      expect(grid.columns).toBe(columns);
      expect(grid.gap).toBe(gap);
    },
  );

  it('keeps the content centered within the max content width', () => {
    expect(getHomeGrid(360, 'mobile', 16, 1200).sidePadding).toBe(16);
    expect(getHomeGrid(1440, 'desktop', 32, 1200).sidePadding).toBe(32 + 120);
  });
});

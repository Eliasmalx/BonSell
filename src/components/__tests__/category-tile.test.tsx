import { fireEvent, render, screen } from '@testing-library/react-native';

import { computeTileGap } from '@/components/category-strip';
import { CATEGORY_TILE_WIDTH, CategoryTile } from '@/components/category-tile';
import { ThemeProvider } from '@/contexts/theme-context';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderTile(props: Partial<React.ComponentProps<typeof CategoryTile>> = {}) {
  const onPress = jest.fn();
  await render(
    <ThemeProvider>
      <CategoryTile label="Huisdieren" icon="paw-outline" selected={false} onPress={onPress} {...props} />
    </ThemeProvider>,
  );
  return { onPress };
}

describe('CategoryTile', () => {
  it('exposes an accessible button with its label', async () => {
    await renderTile();

    const button = screen.getByRole('button', { name: 'Huisdieren' });
    expect(button).not.toBeSelected();
    expect(screen.queryByTestId('category-tile-selected-dot')).toBeNull();
  });

  it('marks the selected state and shows the accent dot', async () => {
    await renderTile({ selected: true });

    expect(screen.getByRole('button')).toBeSelected();
    expect(screen.getByTestId('category-tile-selected-dot')).toBeTruthy();
  });

  it('calls onPress when pressed', async () => {
    const { onPress } = await renderTile();

    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('uses a custom accessibility label and shows the caption', async () => {
    await renderTile({ caption: '12 advertenties', accessibilityLabel: 'Huisdieren, 12 advertenties' });

    expect(screen.getByRole('button', { name: 'Huisdieren, 12 advertenties' })).toBeTruthy();
    expect(screen.getByText('12 advertenties')).toBeTruthy();
  });
});

describe('computeTileGap', () => {
  it.each([328, 360, 600, 720])('leaves a partially visible tile at %ipx', (viewport) => {
    const gap = computeTileGap(viewport);
    const step = CATEGORY_TILE_WIDTH + gap;
    // Visible part of the last tile, measured after the 8px leading padding.
    const remainder = (viewport - 8) % step;

    expect(gap).toBeGreaterThanOrEqual(8);
    expect(gap).toBeLessThanOrEqual(24);
    expect(remainder).toBeGreaterThan(CATEGORY_TILE_WIDTH * 0.2);
    expect(remainder).toBeLessThan(CATEGORY_TILE_WIDTH * 0.8);
  });
});

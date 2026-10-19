import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { PhotoPicker } from '@/components/photo-picker';
import { ThemeProvider } from '@/contexts/theme-context';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderPicker(images: string[], overrides: { adding?: boolean; max?: number } = {}) {
  const handlers = { onAdd: jest.fn(), onRemove: jest.fn(), onMakeCover: jest.fn() };
  await render(
    <ThemeProvider>
      <PhotoPicker
        images={images}
        max={overrides.max ?? 8}
        adding={overrides.adding ?? false}
        {...handlers}
      />
    </ThemeProvider>,
  );
  return handlers;
}

describe('PhotoPicker', () => {
  it('marks the first photo as the cover', async () => {
    await renderPicker(['a.jpg', 'b.jpg']);
    expect(screen.getByText('Cover')).toBeTruthy();
    expect(screen.getByLabelText('Photo 1, cover')).toBeTruthy();
  });

  it('makes another photo the cover when tapped', async () => {
    const { onMakeCover } = await renderPicker(['a.jpg', 'b.jpg']);
    await fireEvent.press(screen.getByRole('button', { name: 'Photo 2. Make it the cover' }));
    expect(onMakeCover).toHaveBeenCalledWith('b.jpg');
  });

  it('removes a photo by uri', async () => {
    const { onRemove } = await renderPicker(['a.jpg', 'b.jpg']);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove photo 2' }));
    expect(onRemove).toHaveBeenCalledWith('b.jpg');
  });

  it('adds photos until the limit', async () => {
    const { onAdd } = await renderPicker(['a.jpg']);
    await fireEvent.press(screen.getByRole('button', { name: 'Add photos' }));
    expect(onAdd).toHaveBeenCalled();
  });

  it('hides the add tile at the limit', async () => {
    await renderPicker(['a.jpg', 'b.jpg'], { max: 2 });
    expect(screen.queryByRole('button', { name: 'Add photos' })).toBeNull();
  });

  it('shows progress while photos are being added', async () => {
    await renderPicker([], { adding: true });
    expect(
      screen.getByRole('button', { name: 'Add photos' }).props.accessibilityState,
    ).toMatchObject({ busy: true, disabled: true });
  });
});

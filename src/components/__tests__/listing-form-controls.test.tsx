import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import '@/i18n';
import { CharacterCount } from '@/components/character-count';
import { ThemedCheckbox } from '@/components/themed-checkbox';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemeProvider } from '@/contexts/theme-context';
import { lightColors } from '@/theme/tokens';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderThemed(element: React.ReactElement) {
  await render(<ThemeProvider>{element}</ThemeProvider>);
}

describe('CharacterCount', () => {
  it('shows the count against the limit', async () => {
    await renderThemed(<CharacterCount count={37} max={100} />);
    expect(screen.getByText('37/100 characters')).toBeTruthy();
  });

  it('uses the error color once the limit is reached', async () => {
    await renderThemed(<CharacterCount count={100} max={100} />);
    const style = StyleSheet.flatten(screen.getByText('100/100 characters').props.style);
    expect(style.color).toBe(lightColors.error);
  });
});

describe('ThemedCheckbox', () => {
  it('toggles and exposes its checked state', async () => {
    const onChange = jest.fn();
    await renderThemed(
      <ThemedCheckbox label="Price negotiable" checked={false} onChange={onChange} />,
    );
    const checkbox = screen.getByRole('checkbox', { name: 'Price negotiable' });
    expect(checkbox.props.accessibilityState).toEqual({ checked: false });
    await fireEvent.press(checkbox);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('ThemedTextInput character count', () => {
  it('shows the counter under the field when asked', async () => {
    await renderThemed(<ThemedTextInput value="Dive gear" maxLength={60} showCharacterCount />);
    expect(screen.getByText('9/60 characters')).toBeTruthy();
  });

  it('puts the error and the counter on the same row', async () => {
    await renderThemed(
      <ThemedTextInput value="abc" maxLength={60} showCharacterCount error="Too short" />,
    );
    const error = screen.getByText('Too short');
    const counter = screen.getByText('3/60 characters');
    // error -> its column wrapper -> footer row; the counter is a direct child of that row.
    expect(error.parent?.parent?.parent).toBe(counter.parent?.parent);
  });

  it('has no counter by default', async () => {
    await renderThemed(<ThemedTextInput value="abc" maxLength={60} />);
    expect(screen.queryByText(/characters/)).toBeNull();
  });
});

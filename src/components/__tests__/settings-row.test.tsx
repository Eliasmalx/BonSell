import { fireEvent, render, screen } from '@testing-library/react-native';

import { SettingsRow, SettingsSection } from '@/components/settings-row';
import { ThemeProvider } from '@/contexts/theme-context';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderThemed(element: React.ReactElement) {
  await render(<ThemeProvider>{element}</ThemeProvider>);
}

describe('SettingsRow', () => {
  it('renders the section title as an uppercase header', async () => {
    await renderThemed(
      <SettingsSection title="Account">
        <SettingsRow label="Email" divider={false} />
      </SettingsSection>,
    );
    expect(screen.getByRole('header')).toHaveTextContent('ACCOUNT');
  });

  it('is a button that includes its value in the label', async () => {
    const onPress = jest.fn();
    await renderThemed(<SettingsRow label="My listings" value="3 active" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'My listings, 3 active' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is not pressable without onPress', async () => {
    await renderThemed(<SettingsRow label="Email" value="ana@example.com" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('ana@example.com')).toBeTruthy();
  });
});

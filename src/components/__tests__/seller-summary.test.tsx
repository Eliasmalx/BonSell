import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { ChatHeader } from '@/components/chat-header';
import { RatingSummary } from '@/components/rating-summary';
import { SellerSummary } from '@/components/seller-summary';
import { ThemeProvider } from '@/contexts/theme-context';
import type { PublicProfile } from '@/lib/public-profile';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const ana: PublicProfile = {
  id: 'u1',
  display_name: 'Ana B.',
  avatar_url: null,
  area_id: 1,
  areas: { slug: 'kralendijk' },
  created_at: '2026-03-15T10:00:00Z',
  // PostgREST returns numeric columns as strings.
  rating_avg: '4.75',
  rating_count: 12,
};

async function renderThemed(element: React.ReactElement) {
  await render(<ThemeProvider>{element}</ThemeProvider>);
}

describe('RatingSummary', () => {
  it('says there are no ratings yet', async () => {
    await renderThemed(<RatingSummary average={0} count={0} />);
    expect(screen.getByText('No ratings yet')).toBeTruthy();
  });

  it('shows the average with one decimal and a pluralized count', async () => {
    await renderThemed(<RatingSummary average={4.75} count={12} />);
    expect(screen.getByText('4.8')).toBeTruthy();
    expect(screen.getByText('· 12 ratings')).toBeTruthy();
    expect(screen.getByLabelText('Rated 4.8 out of 5 from 12 ratings')).toBeTruthy();
  });

  it('uses the singular for one rating', async () => {
    await renderThemed(<RatingSummary average={5} count={1} />);
    expect(screen.getByText('· 1 rating')).toBeTruthy();
  });
});

describe('SellerSummary', () => {
  it('shows name, area, member since and rating, and opens the profile', async () => {
    const onPress = jest.fn();
    await renderThemed(<SellerSummary profile={ana} label="Seller info" onPress={onPress} />);
    expect(screen.getByText('Ana B.')).toBeTruthy();
    expect(screen.getByText('Kralendijk · Member since March 2026')).toBeTruthy();
    expect(screen.getByText('4.8')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('seller-summary'));
    expect(onPress).toHaveBeenCalled();
  });

  it('falls back to the initial when there is no photo', async () => {
    await renderThemed(<SellerSummary profile={ana} onPress={jest.fn()} />);
    expect(screen.getByText('A')).toBeTruthy();
  });
});

describe('ChatHeader', () => {
  it('links to the other person and to the listing', async () => {
    const onOpenProfile = jest.fn();
    const onOpenListing = jest.fn();
    await renderThemed(
      <ChatHeader
        person={ana}
        listingTitle="1BR apartment"
        onOpenProfile={onOpenProfile}
        onOpenListing={onOpenListing}
      />,
    );
    await fireEvent.press(screen.getByTestId('chat-header-profile'));
    await fireEvent.press(screen.getByText('1BR apartment'));
    expect(onOpenProfile).toHaveBeenCalled();
    expect(onOpenListing).toHaveBeenCalled();
  });
});

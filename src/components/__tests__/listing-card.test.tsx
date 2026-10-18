import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { ListingCard, type ListingCardProps } from '@/components/listing-card';
import { ThemeProvider } from '@/contexts/theme-context';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const baseProps: ListingCardProps = {
  title: '1BR apartment for rent in Kralendijk',
  priceLabel: '$550.00',
  categoryLabel: 'Housing',
  categoryIcon: 'home-outline',
  areaLabel: 'Kralendijk',
  dateLabel: 'Oct 17',
  imageUrl: null,
  onPress: jest.fn(),
  accessibilityLabel: '1BR apartment for rent in Kralendijk, $550.00',
};

async function renderCard(props: Partial<ListingCardProps> = {}) {
  await render(
    <ThemeProvider>
      <ListingCard {...baseProps} {...props} />
    </ThemeProvider>,
  );
}

describe('ListingCard', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows price, title, category and "area · date"', async () => {
    await renderCard();
    expect(screen.getByText('$550.00')).toBeTruthy();
    expect(screen.getByText('1BR apartment for rent in Kralendijk')).toBeTruthy();
    expect(screen.getByText('Housing')).toBeTruthy();
    expect(screen.getByText('Kralendijk · Oct 17')).toBeTruthy();
  });

  it('shows the brand mark when the listing has no photo', async () => {
    await renderCard({ imageUrl: null });
    expect(
      screen.getByTestId('listing-image-placeholder', { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it('shows the photo when there is one', async () => {
    await renderCard({ imageUrl: 'https://example.com/photo.jpg' });
    expect(
      screen.queryByTestId('listing-image-placeholder', { includeHiddenElements: true }),
    ).toBeNull();
  });

  it('opens the listing on press', async () => {
    const onPress = jest.fn();
    await renderCard({ onPress });
    await fireEvent.press(screen.getByRole('button', { name: baseProps.accessibilityLabel }));
    expect(onPress).toHaveBeenCalled();
  });

  it('hides the favorite button without a handler', async () => {
    await renderCard();
    expect(screen.queryByTestId('listing-card-favorite')).toBeNull();
  });

  it('toggles the favorite without opening the listing', async () => {
    const onPress = jest.fn();
    const onToggleFavorite = jest.fn();
    await renderCard({ onPress, onToggleFavorite, favoriteLabel: 'Favorite', isFavorite: true });
    const favorite = screen.getByTestId('listing-card-favorite');
    expect(favorite.props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(favorite);
    expect(onToggleFavorite).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });
});

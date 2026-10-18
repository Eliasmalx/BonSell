import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { RateUserPanel } from '@/components/rate-user-panel';
import { ReviewList } from '@/components/review-list';
import { StarRating } from '@/components/star-rating';
import { ThemeProvider } from '@/contexts/theme-context';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderThemed(element: React.ReactElement) {
  await render(<ThemeProvider>{element}</ThemeProvider>);
}

describe('StarRating', () => {
  it('reads as a single image when read-only', async () => {
    await renderThemed(<StarRating rating={4} />);
    expect(screen.getByLabelText('4 stars')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('lets the user pick a rating when interactive', async () => {
    const onChange = jest.fn();
    await renderThemed(<StarRating rating={2} onChange={onChange} />);
    expect(screen.getByRole('radio', { name: '1 star' })).toBeTruthy();
    expect(screen.getByTestId('star-2').props.accessibilityState).toEqual({ checked: true });
    await fireEvent.press(screen.getByTestId('star-5'));
    expect(onChange).toHaveBeenCalledWith(5);
  });
});

describe('RateUserPanel', () => {
  it('explains when rating is not available yet', async () => {
    await renderThemed(<RateUserPanel name="Ana" state="not-yet" onSubmit={jest.fn()} />);
    expect(
      screen.getByText('You can rate Ana once you have both written in this chat.'),
    ).toBeTruthy();
  });

  it('shows that the user already rated', async () => {
    await renderThemed(<RateUserPanel name="Ana" state="rated" onSubmit={jest.fn()} />);
    expect(screen.getByText('You already rated this user')).toBeTruthy();
  });

  it('asks for stars, then sends the rating and thanks the user', async () => {
    const onSubmit = jest.fn().mockResolvedValue('ok');
    await renderThemed(<RateUserPanel name="Ana" state="available" onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByText('Rate Ana'));

    await fireEvent.press(screen.getByText('Submit rating'));
    expect(screen.getByText('Choose from 1 to 5 stars.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('star-4'));
    await fireEvent.changeText(
      screen.getByPlaceholderText('Share your experience...'),
      'Smooth deal',
    );
    await fireEvent.press(screen.getByText('Submit rating'));
    expect(onSubmit).toHaveBeenCalledWith(4, 'Smooth deal');
    expect(await screen.findByText('Thank you for your rating')).toBeTruthy();
  });

  it('reports a duplicate rating', async () => {
    const onSubmit = jest.fn().mockResolvedValue('already-rated');
    await renderThemed(<RateUserPanel name="Ana" state="available" onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByText('Rate Ana'));
    await fireEvent.press(screen.getByTestId('star-5'));
    await fireEvent.press(screen.getByText('Submit rating'));
    expect(await screen.findByText('You already rated this user')).toBeTruthy();
  });
});

describe('ReviewList', () => {
  it('shows reviewer, stars and comment', async () => {
    await renderThemed(
      <ReviewList
        reviews={[
          {
            id: 'r1',
            rating: 5,
            comment: 'Great seller',
            created_at: '2026-10-17T10:00:00Z',
            reviewer: { id: 'u2', display_name: 'Bram', avatar_url: null },
          },
          {
            id: 'r2',
            rating: 3,
            comment: null,
            created_at: '2026-10-16T10:00:00Z',
            reviewer: null,
          },
        ]}
      />,
    );
    expect(screen.getAllByTestId('review-item')).toHaveLength(2);
    expect(screen.getByText('Bram')).toBeTruthy();
    expect(screen.getByText('Great seller')).toBeTruthy();
    expect(screen.getByLabelText('5 stars')).toBeTruthy();
    expect(screen.getByText('Unknown')).toBeTruthy();
  });
});

import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { PhoneSignIn } from '@/components/phone-sign-in';
import { ThemeProvider } from '@/contexts/theme-context';
import { validateOtpCode } from '@/lib/auth-validation';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockSendPhoneCode = jest.fn();
const mockVerifyPhoneCode = jest.fn();
jest.mock('@/lib/auth-provider', () => ({
  useAuth: () => ({ sendPhoneCode: mockSendPhoneCode, verifyPhoneCode: mockVerifyPhoneCode }),
}));

async function renderPhoneSignIn() {
  await render(
    <ThemeProvider>
      <PhoneSignIn />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  mockSendPhoneCode.mockReset().mockResolvedValue({ error: null });
  mockVerifyPhoneCode.mockReset().mockResolvedValue({ error: null });
});

describe('validateOtpCode', () => {
  it('requires the six digits of the SMS code', () => {
    expect(validateOtpCode('')).toBe('codeRequired');
    expect(validateOtpCode('12345')).toBe('codeInvalid');
    expect(validateOtpCode('12a456')).toBe('codeInvalid');
    expect(validateOtpCode('123 456')).toBeNull();
  });
});

describe('PhoneSignIn', () => {
  it('rejects an invalid number without sending anything', async () => {
    await renderPhoneSignIn();
    await fireEvent.changeText(screen.getByLabelText('Phone number'), '123');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(mockSendPhoneCode).not.toHaveBeenCalled();
    expect(screen.getByText(/Enter a valid number/)).toBeTruthy();
  });

  it('sends the code to the normalized number, then verifies it', async () => {
    await renderPhoneSignIn();
    await fireEvent.changeText(screen.getByLabelText('Phone number'), '700 0001');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(mockSendPhoneCode).toHaveBeenCalledWith('+5997000001');

    expect(await screen.findByText('We sent a code by SMS to +599 700 0001.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Code'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(mockVerifyPhoneCode).toHaveBeenCalledWith('+5997000001', '123456');
  });

  it('explains a wrong or expired code', async () => {
    mockVerifyPhoneCode.mockResolvedValue({ error: { code: 'otp_expired', status: 403 } });
    await renderPhoneSignIn();
    await fireEvent.changeText(screen.getByLabelText('Phone number'), '7000001');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    await fireEvent.changeText(await screen.findByLabelText('Code'), '000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(
      await screen.findByText('Wrong or expired code. Check it or ask for a new one.'),
    ).toBeTruthy();
  });

  it('waits before the code can be resent', async () => {
    await renderPhoneSignIn();
    await fireEvent.changeText(screen.getByLabelText('Phone number'), '7000001');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText(/Resend code in \d+ s/)).toBeTruthy();
  });

  it('can go back and change the number', async () => {
    await renderPhoneSignIn();
    await fireEvent.changeText(screen.getByLabelText('Phone number'), '7000001');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Change number' }));
    expect(screen.getByLabelText('Phone number')).toBeTruthy();
  });
});

import { act, renderHook } from '@testing-library/react-native';

import '@/i18n';
import { useEmailAuth } from '@/features/auth/hooks/use-email-auth';

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
jest.mock('@/lib/auth-provider', () => ({
  useAuth: () => ({ signInWithPassword: mockSignIn, signUp: mockSignUp }),
}));

beforeEach(() => {
  mockSignIn.mockReset().mockResolvedValue({ error: null });
  mockSignUp.mockReset().mockResolvedValue({ error: null, needsConfirmation: true });
});

async function fill(
  result: { current: ReturnType<typeof useEmailAuth> },
  email: string,
  password: string,
  confirm = password,
) {
  await act(async () => {
    result.current.setEmail(email);
    result.current.setPassword(password);
    result.current.setConfirmPassword(confirm);
  });
}

describe('useEmailAuth', () => {
  it('shows the validation error on its field and sends nothing', async () => {
    const { result } = await renderHook(() => useEmailAuth('signIn', jest.fn()));
    await fill(result, 'not-an-email', 'secret123');
    await act(async () => result.current.submit());
    expect(mockSignIn).not.toHaveBeenCalled();
    expect(result.current.messageFor('email')).toBeTruthy();
    expect(result.current.messageFor('password')).toBeNull();
  });

  it('asks a new account to confirm its email', async () => {
    const onNeedsConfirmation = jest.fn();
    const { result } = await renderHook(() => useEmailAuth('signUp', onNeedsConfirmation));
    await fill(result, '  ana@example.com ', 'secret123');
    await act(async () => result.current.submit());
    expect(mockSignUp).toHaveBeenCalledWith('ana@example.com', 'secret123');
    expect(onNeedsConfirmation).toHaveBeenCalledWith('ana@example.com');
  });

  it('flags the confirmation field when the passwords differ', async () => {
    const { result } = await renderHook(() => useEmailAuth('signUp', jest.fn()));
    await fill(result, 'ana@example.com', 'secret123', 'secret124');
    await act(async () => result.current.submit());
    expect(mockSignUp).not.toHaveBeenCalled();
    expect(result.current.messageFor('confirm')).toBeTruthy();
  });

  it('offers to resend the link when the email is not confirmed yet', async () => {
    mockSignIn.mockResolvedValue({ error: { code: 'email_not_confirmed', status: 400 } });
    const { result } = await renderHook(() => useEmailAuth('signIn', jest.fn()));
    await fill(result, 'ana@example.com', 'secret123');
    await act(async () => result.current.submit());
    expect(result.current.serverError).toBeTruthy();
    expect(result.current.unconfirmed).toBe(true);
  });
});

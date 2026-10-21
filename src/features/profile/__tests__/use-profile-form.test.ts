import { act, renderHook } from '@testing-library/react-native';

import { useProfileForm } from '@/features/profile/hooks/use-profile-form';
import { emptyProfileForm } from '@/lib/profile-form';

describe('useProfileForm', () => {
  it('shows the errors of an invalid form and clears one when its field changes', async () => {
    const { result } = await renderHook(() => useProfileForm(emptyProfileForm));
    let valid: ReturnType<typeof result.current.validate> = null;
    await act(async () => {
      valid = result.current.validate();
    });
    expect(valid).toBeNull();
    expect(result.current.errors.displayName).toBe('profile.displayNameRequired');

    await act(async () => result.current.setField('displayName', 'Ana'));
    expect(result.current.errors.displayName).toBeUndefined();
  });

  it('returns the normalized phone for a valid form', async () => {
    const { result } = await renderHook(() =>
      useProfileForm({ ...emptyProfileForm, displayName: 'Ana', phone: '700 0001' }),
    );
    let valid: ReturnType<typeof result.current.validate> = null;
    await act(async () => {
      valid = result.current.validate();
    });
    expect(valid).toEqual({ phoneE164: '+5997000001' });
  });
});

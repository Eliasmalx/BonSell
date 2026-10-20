import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { useCountdown } from '@/hooks/use-countdown';
import { authErrorKey } from '@/lib/auth-errors';
import { useAuth } from '@/lib/auth-provider';
import { OTP_LENGTH, authLimits, validateOtpCode } from '@/lib/auth-validation';
import { formatPhoneForInput, normalizePhone } from '@/lib/phone';
import { radius, spacing, typeScale, useTheme } from '@/theme/tokens';

/**
 * Sign in or sign up with a phone number: the number, then the SMS code. A new
 * number creates a new account (separate from email accounts). On success the
 * AuthGate takes over (onboarding for new accounts, or back where they were).
 */
export function PhoneSignIn() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { sendPhoneCode, verifyPhoneCode } = useAuth();
  const { secondsLeft, start } = useCountdown();
  const [phone, setPhone] = useState('');
  /** Number the code was sent to; set means "enter the code" step. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const sendCode = async (e164: string) => {
    setLoading(true);
    setServerError(null);
    const { error } = await sendPhoneCode(e164);
    setLoading(false);
    if (error) {
      setServerError(t(authErrorKey(error, 'sendCode')));
      return false;
    }
    start();
    return true;
  };

  const handleSendCode = async () => {
    Keyboard.dismiss();
    const normalized = normalizePhone(phone);
    if (!normalized.ok || !normalized.e164) {
      setFieldError(t(normalized.ok ? 'auth.phone.required' : 'profile.phoneInvalid'));
      return;
    }
    setFieldError(null);
    if (await sendCode(normalized.e164)) {
      setSentTo(normalized.e164);
      setCode('');
    }
  };

  const handleVerify = async () => {
    if (!sentTo) return;
    Keyboard.dismiss();
    const codeError = validateOtpCode(code);
    setFieldError(codeError ? t(`auth.phone.${codeError}`, authLimits) : null);
    setServerError(null);
    if (codeError) return;

    setLoading(true);
    const { error } = await verifyPhoneCode(sentTo, code);
    setLoading(false);
    if (error) setServerError(t(authErrorKey(error, 'verifyCode')));
  };

  const changeNumber = () => {
    setSentTo(null);
    setCode('');
    setFieldError(null);
    setServerError(null);
  };

  const errorBox = serverError ? (
    <View
      style={[styles.message, { borderColor: colors.error }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <ThemedText style={{ color: colors.error }}>{serverError}</ThemedText>
    </View>
  ) : null;

  if (!sentTo) {
    return (
      <>
        <View>
          <ThemedTextInput
            label={t('auth.phone.label')}
            placeholder={t('auth.onboarding.phonePlaceholder')}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            onSubmitEditing={() => void handleSendCode()}
            error={fieldError}
          />
          {!fieldError ? (
            <ThemedText variant="bodySmall" style={styles.hint}>
              {t('auth.phone.hint', authLimits)}
            </ThemedText>
          ) : null}
        </View>
        {errorBox}
        <ThemedButton
          title={loading ? t('common.loading') : t('auth.phone.sendCode')}
          onPress={() => void handleSendCode()}
          disabled={loading}
          fullWidth
        />
      </>
    );
  }

  return (
    <>
      <ThemedText>{t('auth.phone.codeSent', { phone: formatPhoneForInput(sentTo) })}</ThemedText>
      <View>
        <ThemedTextInput
          label={t('auth.phone.codeLabel')}
          placeholder={'0'.repeat(OTP_LENGTH)}
          value={code}
          onChangeText={(text) => setCode(text.replace(/[^\d]/g, '').slice(0, OTP_LENGTH))}
          keyboardType="number-pad"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          maxLength={OTP_LENGTH}
          onSubmitEditing={() => void handleVerify()}
          style={styles.codeInput}
          error={fieldError}
        />
      </View>
      {errorBox}
      <ThemedButton
        title={loading ? t('common.loading') : t('auth.phone.verify')}
        onPress={() => void handleVerify()}
        disabled={loading}
        fullWidth
      />
      <View style={styles.links}>
        <Pressable
          onPress={() => void sendCode(sentTo)}
          disabled={loading || secondsLeft > 0}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading || secondsLeft > 0 }}
          style={styles.link}
        >
          <ThemedText
            variant="label"
            style={{ color: secondsLeft > 0 ? colors.textSecondary : colors.primary }}
          >
            {secondsLeft > 0
              ? t('auth.phone.resendIn', { seconds: secondsLeft })
              : t('auth.phone.resend')}
          </ThemedText>
        </Pressable>
        <Pressable onPress={changeNumber} accessibilityRole="button" style={styles.link}>
          <ThemedText variant="label" style={{ color: colors.primary }}>
            {t('auth.phone.changeNumber')}
          </ThemedText>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: spacing.one },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
  codeInput: { ...typeScale.h3, letterSpacing: 8, textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.one },
});

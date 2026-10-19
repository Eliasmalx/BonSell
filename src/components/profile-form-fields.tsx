import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AreaPicker } from '@/components/area-picker';
import { ThemedCheckbox } from '@/components/themed-checkbox';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  type ProfileFormErrors,
  type ProfileFormValues,
} from '@/lib/profile-form';
import { spacing } from '@/theme/tokens';

type ProfileFormFieldsProps = {
  values: ProfileFormValues;
  onChange: <K extends keyof ProfileFormValues>(field: K, value: ProfileFormValues[K]) => void;
  errors: ProfileFormErrors;
};

/** Name, area, bio and contact fields, shared by onboarding and "Edit profile". */
export function ProfileFormFields({ values, onChange, errors }: ProfileFormFieldsProps) {
  const { t } = useTranslation();
  const hasPhone = values.phone.trim().length > 0;

  return (
    <>
      <View>
        <ThemedTextInput
          label={t('profile.displayName')}
          placeholder={t('auth.onboarding.displayNamePlaceholder')}
          value={values.displayName}
          onChangeText={(text) => onChange('displayName', text)}
          autoCapitalize="words"
          autoComplete="name"
          maxLength={DISPLAY_NAME_MAX}
          showCharacterCount
          error={errors.displayName ? t(errors.displayName) : null}
        />
      </View>

      <AreaPicker
        label={t('profile.area')}
        value={values.areaId}
        onChange={(id) => onChange('areaId', id)}
      />

      <View>
        <ThemedTextInput
          label={t('auth.onboarding.bio')}
          placeholder={t('auth.onboarding.bioPlaceholder')}
          value={values.bio}
          onChangeText={(text) => onChange('bio', text)}
          maxLength={BIO_MAX}
          multiline
          numberOfLines={3}
          style={styles.bio}
          showCharacterCount
          error={errors.bio ? t(errors.bio, { max: BIO_MAX }) : null}
        />
      </View>

      <View style={styles.contact}>
        <View>
          <ThemedTextInput
            label={t('auth.onboarding.phone')}
            placeholder={t('auth.onboarding.phonePlaceholder')}
            value={values.phone}
            onChangeText={(text) => onChange('phone', text)}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            error={errors.phone ? t(errors.phone) : null}
          />
        </View>
        <ThemedText variant="bodySmall">{t('profile.phoneHint')}</ThemedText>
        {/* Revealing only makes sense once there is a number to show. */}
        {hasPhone ? (
          <ThemedCheckbox
            label={t('auth.onboarding.phoneRevealed')}
            checked={values.phoneRevealed}
            onChange={(checked) => onChange('phoneRevealed', checked)}
          />
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  bio: { minHeight: 88, textAlignVertical: 'top' },
  contact: { gap: spacing.two },
});

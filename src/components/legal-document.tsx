import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  LEGAL_MINIMUM_AGE,
  LEGAL_OPERATOR,
} from '@/constants/legal';
import { spacing } from '@/theme/tokens';

type LegalSection = { title: string; body: string };

/** Renders `legal.<doc>`: a title, an intro and titled sections from the locale files. */
export function LegalDocument({ doc }: { doc: 'privacy' | 'terms' }) {
  const { t, i18n } = useTranslation();
  const values = {
    email: LEGAL_CONTACT_EMAIL,
    operator: LEGAL_OPERATOR,
    minimumAge: LEGAL_MINIMUM_AGE,
  };
  const sections = t(`legal.${doc}.sections`, { ...values, returnObjects: true }) as
    LegalSection[] | string;
  const updated = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'long' }).format(
    new Date(`${LEGAL_LAST_UPDATED}T12:00:00`),
  );

  return (
    <Screen title={t(`legal.${doc}.title`)}>
      <ScrollView contentContainerStyle={styles.container}>
        <ThemedText variant="muted">{t('legal.lastUpdated', { date: updated })}</ThemedText>
        <ThemedText variant="body">{t(`legal.${doc}.intro`, values)}</ThemedText>
        {Array.isArray(sections)
          ? sections.map((section) => (
              <View key={section.title} style={styles.section}>
                <ThemedText variant="h3" accessibilityRole="header">
                  {section.title}
                </ThemedText>
                {section.body.split('\n').map((paragraph, index) => (
                  <ThemedText key={index} variant="body">
                    {paragraph}
                  </ThemedText>
                ))}
              </View>
            ))
          : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.four, paddingTop: spacing.two, paddingBottom: spacing.five },
  section: { gap: spacing.two },
});

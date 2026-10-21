import { render, screen } from '@testing-library/react-native';

import { LegalDocument } from '@/components/legal-document';
import { LEGAL_CONTACT_EMAIL } from '@/constants/legal';
import { ThemeProvider } from '@/contexts/theme-context';
import i18n from '@/i18n';
import en from '@/i18n/locales/en.json';
import es from '@/i18n/locales/es.json';
import nl from '@/i18n/locales/nl.json';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// The real Screen needs the router and auth; only the content matters here.
jest.mock('@/components/screen', () => {
  const { Text, View } = jest.requireActual('react-native');
  return {
    Screen: ({ title, children }: { title?: string; children: React.ReactNode }) => (
      <View>
        <Text>{title}</Text>
        {children}
      </View>
    ),
  };
});

describe('LegalDocument', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders the privacy policy with every section and the contact email', async () => {
    await render(
      <ThemeProvider>
        <LegalDocument doc="privacy" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Privacy policy')).toBeTruthy();
    expect(screen.getAllByRole('header')).toHaveLength(en.legal.privacy.sections.length);
    const email = new RegExp(LEGAL_CONTACT_EMAIL.replace(/[.<>]/g, '\\$&'));
    expect(screen.getAllByText(email).length).toBeGreaterThan(0);
    expect(screen.queryByText(/\{\{/)).toBeNull();
  });

  it('renders the terms in the active language', async () => {
    await i18n.changeLanguage('es');
    await render(
      <ThemeProvider>
        <LegalDocument doc="terms" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Condiciones de uso')).toBeTruthy();
    expect(screen.getByText(es.legal.terms.sections[0].title)).toBeTruthy();
  });

  it('has the same sections in every language', () => {
    for (const doc of ['privacy', 'terms'] as const) {
      expect(nl.legal[doc].sections).toHaveLength(en.legal[doc].sections.length);
      expect(es.legal[doc].sections).toHaveLength(en.legal[doc].sections.length);
    }
  });
});

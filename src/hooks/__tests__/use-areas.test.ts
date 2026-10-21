import i18n from '@/i18n';
import { areaLabel } from '@/hooks/use-areas';

describe('areaLabel', () => {
  it('names a known area', () => {
    expect(areaLabel(i18n.t, 'kralendijk')).toBe('Kralendijk');
  });

  it('falls back to the slug for an unknown area', () => {
    expect(areaLabel(i18n.t, 'lac-bay')).toBe('lac-bay');
  });
});

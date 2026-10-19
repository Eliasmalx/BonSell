import { formatPhoneForInput, normalizePhone } from '@/lib/phone';

describe('normalizePhone', () => {
  it('treats an empty field as "no phone"', () => {
    expect(normalizePhone('')).toEqual({ ok: true, e164: null });
    expect(normalizePhone('   ')).toEqual({ ok: true, e164: null });
  });

  it('adds +599 to local Bonaire numbers', () => {
    expect(normalizePhone('701 1234')).toEqual({ ok: true, e164: '+5997011234' });
    expect(normalizePhone('701-1234')).toEqual({ ok: true, e164: '+5997011234' });
    expect(normalizePhone('7011234')).toEqual({ ok: true, e164: '+5997011234' });
  });

  it('accepts 599 without the plus', () => {
    expect(normalizePhone('599 701 1234')).toEqual({ ok: true, e164: '+5997011234' });
  });

  it('keeps international numbers', () => {
    expect(normalizePhone('+599 701 1234')).toEqual({ ok: true, e164: '+5997011234' });
    expect(normalizePhone('+31 6 1234 5678')).toEqual({ ok: true, e164: '+31612345678' });
    expect(normalizePhone('(+1) 305-555-0100')).toEqual({ ok: true, e164: '+13055550100' });
    expect(normalizePhone('0031 6 12345678')).toEqual({ ok: true, e164: '+31612345678' });
  });

  it('rejects anything else', () => {
    expect(normalizePhone('abc')).toEqual({ ok: false });
    expect(normalizePhone('12345')).toEqual({ ok: false });
    expect(normalizePhone('+0 123 4567')).toEqual({ ok: false });
    expect(normalizePhone('+1234567890123456')).toEqual({ ok: false });
    expect(normalizePhone('701 1234 ext 5')).toEqual({ ok: false });
  });
});

describe('formatPhoneForInput', () => {
  it('formats Bonaire numbers and leaves others as stored', () => {
    expect(formatPhoneForInput('+5997011234')).toBe('+599 701 1234');
    expect(formatPhoneForInput('+31612345678')).toBe('+31612345678');
    expect(formatPhoneForInput(null)).toBe('');
  });
});

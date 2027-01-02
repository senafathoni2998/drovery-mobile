import { currentLanguage, localeTag, setLanguage, t } from '@/i18n';
import { MONTHS, formatWireDate, formatWireTime } from '@/features/delivery/utils/pickupDateTime';
import { PACKAGE_TYPES } from '@/features/delivery/packageTypes';
import { statusMeta } from '@/services/deliveryStatus';

afterEach(() => setLanguage('en'));

describe('t', () => {
  it('is the English text itself, with its holes filled in', () => {
    expect(t('Step {step} of {count}', { step: 2, count: 5 })).toBe('Step 2 of 5');
    expect(localeTag()).toBeUndefined();
  });

  it('speaks Indonesian, in the order of that language', () => {
    setLanguage('id');
    expect(currentLanguage()).toBe('id');
    expect(t('Step {step} of {count}', { step: 2, count: 5 })).toBe('Langkah 2 dari 5');
    expect(t('{month} {day}, {year}', { month: 'Jan', day: 3, year: '2027' })).toBe('3 Jan 2027');
    expect(localeTag()).toBe('id-ID');
  });

  it('writes numbers as in each language', () => {
    expect(t('{weight} kg', { weight: 1.5 })).toBe('1.5 kg');
    setLanguage('id');
    expect(t('{weight} kg', { weight: 1.5 })).toBe('1,5 kg');
    expect(t('{weight} kg', { weight: 'x' })).toBe('x kg');
  });

  it('shows a text without a translation in English, and a hole without a value as it is', () => {
    setLanguage('id');
    expect(t('Nobody translated this {thing}')).toBe('Nobody translated this {thing}');
  });

  it('leaves what is filled in alone, whatever is in it', () => {
    expect(t('For {receiver}', { receiver: '$& {receiver}' })).toBe('For $& {receiver}');
  });
});

describe('what is made once, when the app starts', () => {
  it('asks for the language each time', () => {
    expect([PACKAGE_TYPES[0].label, statusMeta('IN_TRANSIT').label]).toEqual(['Food', 'In Transit']);
    setLanguage('id');
    expect([PACKAGE_TYPES[0].label, statusMeta('IN_TRANSIT').label]).toEqual(['Makanan', 'Dalam perjalanan']);
  });
});

describe('dates and times', () => {
  it('are written as in each language', () => {
    expect([formatWireDate('2027-05-09'), formatWireTime('14:05')]).toEqual(['May 9, 2027', '02:05 PM']);
    setLanguage('id');
    expect([formatWireDate('2027-05-09'), formatWireTime('14:05')]).toEqual(['9 Mei 2027', '14.05']);
    expect(MONTHS.map((month) => t(month)).join(' ')).toBe('Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des');
  });
});

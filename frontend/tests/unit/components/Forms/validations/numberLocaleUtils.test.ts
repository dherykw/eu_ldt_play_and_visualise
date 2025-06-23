import {
  formatLocalizedNumber,
  parseLocalizedNumber,
} from '../../../../../src/components/Forms/validations/numberLocaleUtils';

describe('parseLocalizedNumber', () => {
  describe('when handling invalid or empty inputs', () => {
    it('should return NaN for null', () => {
      expect(parseLocalizedNumber(null, 'es-ES')).toBe(NaN);
    });

    it('should return NaN for undefined', () => {
      expect(parseLocalizedNumber(undefined, 'es-ES')).toBe(NaN);
    });

    it('should return NaN for an empty string', () => {
      expect(parseLocalizedNumber('', 'es-ES')).toBe(NaN);
    });

    it('should return NaN for a string with only whitespace', () => {
      expect(parseLocalizedNumber('   ', 'es-ES')).toBe(NaN);
    });

    it('should return NaN for a string with only the decimal separator', () => {
      expect(parseLocalizedNumber(',', 'es-ES')).toBe(NaN);
      expect(parseLocalizedNumber('.', 'en-GB')).toBe(NaN);
    });

    it('should return NaN for non-numeric text', () => {
      expect(parseLocalizedNumber('not a number', 'en-GB')).toBe(NaN);
    });

    it('should return NaN for invalid numeric formats', () => {
      expect(parseLocalizedNumber('1.2.3', 'en-GB')).toBe(NaN);
      expect(parseLocalizedNumber('1,2,3', 'es-ES')).toBe(NaN);
      expect(parseLocalizedNumber('--5', 'de-DE')).toBe(NaN);
    });
  });

  describe('when handling unknown locales', () => {
    it('should use defaultConfig (en-US like) when locale is not found', () => {
      expect(parseLocalizedNumber('1,234.56', 'un-UN')).toBe(1234.56);
      expect(parseLocalizedNumber('1234.56', 'un-UN')).toBe(1234.56);
      expect(parseLocalizedNumber('1234,56', 'un-UN')).toBe(123456);
    });
  });

  describe.each([
    {
      locale: 'es-ES',
      groupSeparator: '.',
      decimalSeparator: ',',
      description: 'Spanish (es-ES)',
    },
    {
      locale: 'de-DE',
      groupSeparator: '.',
      decimalSeparator: ',',
      description: 'German (de-DE)',
    },
    {
      locale: 'en-GB',
      groupSeparator: ',',
      decimalSeparator: '.',
      description: 'British English (en-GB)',
    },
    {
      locale: 'fr-FR',
      groupSeparator: '\u202F',
      decimalSeparator: ',',
      description: 'French (fr-FR)',
    },
  ])('with locale: $description ($locale)', ({ locale, groupSeparator, decimalSeparator }) => {
    it('should parse a positive integer with group separators', () => {
      const formattedString = `1${groupSeparator}234${groupSeparator}567`;
      expect(parseLocalizedNumber(formattedString, locale)).toBe(1234567);
    });

    it('should parse a positive decimal number', () => {
      const formattedString = `1234${decimalSeparator}56`;
      expect(parseLocalizedNumber(formattedString, locale)).toBe(1234.56);
    });

    it('should parse a complex number with both separators', () => {
      const formattedString = `1${groupSeparator}234${groupSeparator}567${decimalSeparator}89`;
      expect(parseLocalizedNumber(formattedString, locale)).toBe(1234567.89);
    });

    it('should parse a negative number with separators', () => {
      const formattedString = `-1${groupSeparator}234${decimalSeparator}56`;
      expect(parseLocalizedNumber(formattedString, locale)).toBe(-1234.56);
    });

    it('should parse zero correctly', () => {
      expect(parseLocalizedNumber('0', locale)).toBe(0);
      expect(parseLocalizedNumber(`0${decimalSeparator}0`, locale)).toBe(0);
    });
  });
});

describe('formatLocalizedNumber', () => {
  describe('when handling invalid or empty inputs', () => {
    it('should return an empty string for null', () => {
      expect(formatLocalizedNumber(null, 'es-ES')).toBe('');
    });

    it('should return an empty string for undefined', () => {
      expect(formatLocalizedNumber(undefined, 'es-ES')).toBe('');
    });

    it('should return an empty string for NaN', () => {
      expect(formatLocalizedNumber(NaN, 'es-ES')).toBe('');
    });
  });

  describe.each([
    { locale: 'es-ES', expected: '1.234.567,89', expectedInt: '-12.345', expectedPosInt: '12.345' },
    { locale: 'de-DE', expected: '1.234.567,89', expectedInt: '-12.345', expectedPosInt: '12.345' },
    { locale: 'en-GB', expected: '1,234,567.89', expectedInt: '-12,345', expectedPosInt: '12,345' },
    {
      locale: 'fr-FR',
      expected: '1\u202F234\u202F567,89',
      expectedInt: '-12\u202F345',
      expectedPosInt: '12\u202F345',
    },
  ])('with locale: $locale', ({ locale, expected, expectedInt, expectedPosInt }) => {
    it('should format a large decimal number correctly', () => {
      expect(formatLocalizedNumber(1234567.89, locale)).toBe(expected);
    });

    it('should format a negative integer correctly', () => {
      expect(formatLocalizedNumber(-12345, locale)).toBe(expectedInt);
    });

    it('should format a positive integer correctly', () => {
      expect(formatLocalizedNumber(12345, locale)).toBe(expectedPosInt);
    });

    it('should format zero correctly', () => {
      expect(formatLocalizedNumber(0, locale)).toBe('0');
    });
  });

  describe('with formatting options', () => {
    it('should format without group separators when useGrouping is false', () => {
      expect(formatLocalizedNumber(1234567.89, 'en-GB', { useGrouping: false })).toBe('1234567.89');
    });

    it('should format to a specific number of fraction digits', () => {
      expect(formatLocalizedNumber(123.456, 'de-DE', { minimumFractionDigits: 3 })).toBe('123,456');
      expect(formatLocalizedNumber(123.456, 'en-GB', { maximumFractionDigits: 1 })).toBe('123.5');
    });
  });
});

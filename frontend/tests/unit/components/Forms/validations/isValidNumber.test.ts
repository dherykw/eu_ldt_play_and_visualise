// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { isValidNumber } from '../../../../../src/components/Forms/validations/isValidNumber';

describe('isValidNumber', () => {
  describe('Basic numeric values', () => {
    it('should return true for integers', () => {
      expect(isValidNumber(123, 6, false)).toBe(true);
    });

    it('should return true for zero', () => {
      expect(isValidNumber(0, 6, false)).toBe(true);
    });

    it('should handle negative zero correctly', () => {
      expect(isValidNumber(-0, 6, false)).toBe(true);
    });

    it('should handle positive sign in numbers', () => {
      expect(isValidNumber('+123', 6, false)).toBe(true);
      expect(isValidNumber('+12.34', 6, false)).toBe(true);
    });
  });

  describe('Decimal places validation', () => {
    it('should return true for numbers with fewer decimal places than the limit', () => {
      expect(isValidNumber(12.34, 6, false)).toBe(true);
      expect(isValidNumber(12.34567, 6, false)).toBe(true);
    });

    it('should return true for numbers with exactly the limit of decimal places', () => {
      expect(isValidNumber(12.345678, 6, false)).toBe(true);
    });

    it('should return false for numbers with more decimal places than the limit', () => {
      expect(isValidNumber(12.3456789, 6, false)).toBe(false);
      expect(isValidNumber(0.1234567, 6, false)).toBe(false);
    });

    it('should handle different decimal place limits correctly', () => {
      expect(isValidNumber(1.23, 2, false)).toBe(true);
      expect(isValidNumber(1.234, 2, false)).toBe(false);
      expect(isValidNumber(1.2345, 4, false)).toBe(true);
    });

    it('should return true for numbers that are exactly integers when decimalPlaces is 0', () => {
      expect(isValidNumber(123, 0, false)).toBe(true);
    });

    it('should return false for numbers with any decimal places when decimalPlaces is 0', () => {
      expect(isValidNumber(123.1, 0, false)).toBe(false);
    });
  });

  describe('Negative numbers', () => {
    it('should return true for negative numbers with valid decimal places', () => {
      expect(isValidNumber(-12.345678, 6, true)).toBe(true);
    });

    it('should return false for negative numbers with invalid decimal places', () => {
      expect(isValidNumber(-12.3456789, 6, true)).toBe(false);
    });

    it('should return false for negative numbers when negatives are not allowed', () => {
      expect(isValidNumber(-123, 6, false)).toBe(false);
      expect(isValidNumber(-12.34, 6, false)).toBe(false);
    });

    it('should return false for negative string values when negatives are not allowed', () => {
      expect(isValidNumber('-123', 6, false)).toBe(false);
      expect(isValidNumber('-12.34', 6, false)).toBe(false);
    });
  });

  describe('String representations', () => {
    it('should return true for string representations of integers', () => {
      expect(isValidNumber('123', 6, false)).toBe(true);
    });

    it('should return true for string representations of numbers with valid decimal places', () => {
      expect(isValidNumber('12.345', 6, false)).toBe(true);
      expect(isValidNumber('-12.345678', 6, true)).toBe(true);
    });

    it('should return false for string representations of numbers with invalid decimal places', () => {
      expect(isValidNumber('12.3456789', 6, false)).toBe(false);
      expect(isValidNumber('-0.1234567', 6, true)).toBe(false);
    });

    it('should return false for non-numeric strings', () => {
      expect(isValidNumber('abc', 6, false)).toBe(false);
    });
  });

  describe('Edge cases', () => {
    it('should return true for empty string', () => {
      expect(isValidNumber('', 6, false)).toBe(true);
    });

    it('should return true for null', () => {
      expect(isValidNumber(null, 6, false)).toBe(true);
    });

    it('should return true for undefined', () => {
      expect(isValidNumber(undefined, 6, false)).toBe(true);
    });
  });

  describe('Invalid values', () => {
    it('should return false for invalid numbers', () => {
      expect(isValidNumber('++', 0, false)).toBe(false);
      expect(isValidNumber('--', 0, false)).toBe(false);
      expect(isValidNumber('+-', 0, false)).toBe(false);
      expect(isValidNumber('-+', 0, false)).toBe(false);
    });

    it('should return false for numbers starting with decimal point', () => {
      expect(isValidNumber('.123', 6, false)).toBe(false);
      expect(isValidNumber('.5', 6, false)).toBe(false);
    });

    it('should return false for numbers ending with decimal point', () => {
      expect(isValidNumber('123.', 6, false)).toBe(false);
      expect(isValidNumber('5.', 6, false)).toBe(false);
    });

    it('should return false for scientific notation strings', () => {
      expect(isValidNumber('1e10', 6, false)).toBe(false);
      expect(isValidNumber('1E5', 6, false)).toBe(false);
      expect(isValidNumber('1.5e-3', 6, false)).toBe(false);
    });

    it('should return false for NaN value', () => {
      expect(isValidNumber(NaN, 6, false)).toBe(false);
    });

    it('should return false for boolean values', () => {
      expect(isValidNumber(true, 6, false)).toBe(false);
      expect(isValidNumber(false, 6, false)).toBe(false);
    });

    it('should handle numbers with leading zeros', () => {
      expect(isValidNumber('0123', 6, false)).toBe(true);
      expect(isValidNumber('007', 6, false)).toBe(true);
    });

    it('should return false for numbers with commas', () => {
      expect(isValidNumber('12,34', 6, false)).toBe(false);
      expect(isValidNumber('1,234', 6, false)).toBe(false);
    });

    it('should return false for hexadecimal strings', () => {
      expect(isValidNumber('0xFF', 6, false)).toBe(false);
      expect(isValidNumber('0x10', 6, false)).toBe(false);
    });

    it('should return false for objects and arrays', () => {
      expect(isValidNumber({}, 6, false)).toBe(false);
      expect(isValidNumber([], 6, false)).toBe(false);
      expect(isValidNumber([1], 6, false)).toBe(false);
    });

    it('should return false for string with only spaces', () => {
      expect(isValidNumber('   ', 6, false)).toBe(false);
      expect(isValidNumber('  ', 6, false)).toBe(false);
    });

    it('should return false for Infinity values', () => {
      expect(isValidNumber(Infinity, 6, false)).toBe(false);
      expect(isValidNumber(-Infinity, 6, true)).toBe(false);
    });

    it('should handle strings with spaces', () => {
      expect(isValidNumber(' 123 ', 6, false)).toBe(false);
      expect(isValidNumber('123 ', 6, false)).toBe(false);
      expect(isValidNumber(' 123', 6, false)).toBe(false);
    });

    it('should return false for strings with multiple decimal points', () => {
      expect(isValidNumber('12.34.56', 6, false)).toBe(false);
    });
  });
});

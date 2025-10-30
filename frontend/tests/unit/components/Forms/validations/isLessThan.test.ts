// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import isLessThan from '../../../../../src/components/Forms/validations/isLessThan';

describe('isLessThan', () => {
  describe('Valid Numeric Comparisons', () => {
    it('should return true when valA is less than valB (numbers)', () => {
      expect(isLessThan(5, 10)).toBe(true);
    });

    it('should return false when valA is greater than valB (numbers)', () => {
      expect(isLessThan(10, 5)).toBe(false);
    });

    it('should return false when valA is equal to valB (numbers)', () => {
      expect(isLessThan(7, 7)).toBe(false);
    });
  });

  describe('String Numeric Comparisons', () => {
    it('should return true when valA is less than valB (string numbers)', () => {
      expect(isLessThan('5', '10')).toBe(true);
    });

    it('should return false when valA is greater than valB (string numbers)', () => {
      expect(isLessThan('10', '5')).toBe(false);
    });

    it('should return false when valA is equal to valB (string numbers)', () => {
      expect(isLessThan('7', '7')).toBe(false);
    });
  });

  describe('Mixed String and Number Inputs', () => {
    it('should return true when valA is a number and valB is a string number', () => {
      expect(isLessThan(5, '10')).toBe(true);
    });

    it('should return false when valA is a string number and valB is a number', () => {
      expect(isLessThan('10', 5)).toBe(false);
    });
  });

  describe('Empty String Inputs', () => {
    it('should return true when valA is an empty string', () => {
      expect(isLessThan('', 10)).toBe(true);
    });

    it('should return true when valB is an empty string', () => {
      expect(isLessThan(5, '')).toBe(true);
    });

    it('should return true when both valA and valB are empty strings', () => {
      expect(isLessThan('', '')).toBe(true);
    });
  });

  describe('Non-Numeric String Inputs (leading to NaN)', () => {
    it('should return true when valA is a non-numeric string', () => {
      expect(isLessThan('abc', 10)).toBe(true);
    });

    it('should return true when valB is a non-numeric string', () => {
      expect(isLessThan(5, 'xyz')).toBe(true);
    });

    it('should return true when both valA and valB are non-numeric strings', () => {
      expect(isLessThan('abc', 'xyz')).toBe(true);
    });
  });

  describe('Zero and Negative Numbers', () => {
    it('should return true for negative numbers when valA is less than valB', () => {
      expect(isLessThan(-10, -5)).toBe(true);
    });

    it('should return false for negative numbers when valA is greater than valB', () => {
      expect(isLessThan(-5, -10)).toBe(false);
    });

    it('should return true when valA is negative and valB is zero', () => {
      expect(isLessThan(-5, 0)).toBe(true);
    });

    it('should return false when valA is zero and valB is negative', () => {
      expect(isLessThan(0, -5)).toBe(false);
    });
  });

  describe('Floating Point Numbers', () => {
    it('should return true for floating point numbers when valA is less than valB', () => {
      expect(isLessThan(5.5, 5.6)).toBe(true);
    });

    it('should return false for floating point numbers when valA is greater than valB', () => {
      expect(isLessThan(5.6, 5.5)).toBe(false);
    });

    it('should return false for floating point numbers when valA is equal to valB', () => {
      expect(isLessThan(5.5, 5.5)).toBe(false);
    });
  });
});

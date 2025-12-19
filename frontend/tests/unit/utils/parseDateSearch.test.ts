// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */

import { parseDateSearch } from '../../../src/utils/parseDateSearch';

describe('parseDateSearch', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-12-17T10:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('empty or invalid input', () => {
    it('should return partial for empty string', () => {
      const result = parseDateSearch('');
      expect(result).toEqual({ type: 'partial' });
    });

    it('should return invalid for letters only', () => {
      const result = parseDateSearch('abc');
      expect(result).toEqual({ type: 'invalid' });
    });

    it('should return invalid for mixed letters and numbers', () => {
      const result = parseDateSearch('16abc');
      expect(result).toEqual({ type: 'invalid' });
    });

    it('should return invalid for special characters', () => {
      const result = parseDateSearch('16@12');
      expect(result).toEqual({ type: 'invalid' });
    });

    it('should return partial for single digit', () => {
      const result = parseDateSearch('1');
      expect(result).toEqual({ type: 'partial' });
    });

    it('should return partial for single slash', () => {
      const result = parseDateSearch('/');
      expect(result).toEqual({ type: 'partial' });
    });

    it('should return partial for slash with single digit', () => {
      const result = parseDateSearch('1/');
      expect(result).toEqual({ type: 'partial' });
    });

    it('should return partial for incomplete DD format', () => {
      const result = parseDateSearch('1');
      expect(result).toEqual({ type: 'partial' });
    });

    it('should return partial for incomplete DD/MM format', () => {
      const result = parseDateSearch('16/1');
      expect(result).toEqual({ type: 'partial' });
    });

    it('should return partial for incomplete DD/MM/YYYY format', () => {
      const result = parseDateSearch('16/12/202');
      expect(result).toEqual({ type: 'partial' });
    });
  });

  describe('DD format (day only)', () => {
    it('should parse DD format using current month and year', () => {
      const result = parseDateSearch('16');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-12-16T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-12-16T23:59:59.999Z');
      }
    });

    it('should parse DD format with leading zero', () => {
      const result = parseDateSearch('01');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-12-01T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-12-01T23:59:59.999Z');
      }
    });

    it('should parse DD format for day 31', () => {
      const result = parseDateSearch('31');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-12-31T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-12-31T23:59:59.999Z');
      }
    });
  });

  describe('DD/MM format (day and month)', () => {
    it('should parse DD/MM format using current year', () => {
      const result = parseDateSearch('16/12');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-12-16T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-12-16T23:59:59.999Z');
      }
    });

    it('should parse DD/MM format for January', () => {
      const result = parseDateSearch('15/01');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-01-15T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-01-15T23:59:59.999Z');
      }
    });

    it('should parse DD/MM format for December', () => {
      const result = parseDateSearch('25/12');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-12-25T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-12-25T23:59:59.999Z');
      }
    });
  });

  describe('DD/MM/YYYY format (full date)', () => {
    it('should parse full date format', () => {
      const result = parseDateSearch('16/12/2025');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-12-16T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-12-16T23:59:59.999Z');
      }
    });

    it('should parse full date format for different year', () => {
      const result = parseDateSearch('01/01/2024');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2024-01-01T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2024-01-01T23:59:59.999Z');
      }
    });

    it('should parse full date format for leap year', () => {
      const result = parseDateSearch('29/02/2024');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2024-02-29T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2024-02-29T23:59:59.999Z');
      }
    });

    it('should parse full date format for end of year', () => {
      const result = parseDateSearch('31/12/2025');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('2025-12-31T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('2025-12-31T23:59:59.999Z');
      }
    });
  });

  describe('edge cases', () => {
    it('should handle date with all zeros', () => {
      const result = parseDateSearch('00/00/0000');

      expect(result.type).toBe('valid');
      if (result.type === 'valid') {
        expect(result.dateRange.startOfDay).toBe('0000-00-00T00:00:00.000Z');
        expect(result.dateRange.endOfDay).toBe('0000-00-00T23:59:59.999Z');
      }
    });

    it('should handle whitespace', () => {
      const result = parseDateSearch(' ');
      expect(result).toEqual({ type: 'invalid' });
    });

    it('should handle date with spaces', () => {
      const result = parseDateSearch('16 / 12 / 2025');
      expect(result).toEqual({ type: 'invalid' });
    });
  });
});

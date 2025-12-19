// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { formatDateTime, formatDate } from '../../../src/utils/dateUtils';

describe('dateUtils', () => {
  describe('formatDateTime', () => {
    it('should format valid date string to DD/MM/YYYY  HH:mm:ss', () => {
      const result = formatDateTime('2025-01-15T10:30:45Z');
      expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}\s{2}\d{2}:\d{2}:\d{2}$/);
    });

    it('should format Date object to DD/MM/YYYY  HH:mm:ss', () => {
      const date = new Date('2025-01-15T10:30:45Z');
      const result = formatDateTime(date);
      expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}\s{2}\d{2}:\d{2}:\d{2}$/);
    });

    it('should return "-" for null', () => {
      const result = formatDateTime(null);
      expect(result).toBe('-');
    });

    it('should return "-" for undefined', () => {
      const result = formatDateTime(undefined);
      expect(result).toBe('-');
    });

    it('should return "-" for invalid date string', () => {
      const result = formatDateTime('invalid-date');
      expect(result).toBe('-');
    });

    it('should handle edge case with empty string', () => {
      const result = formatDateTime('');
      expect(result).toBe('-');
    });
  });

  describe('formatDate', () => {
    it('should format valid date string to DD/MM/YYYY', () => {
      const result = formatDate('2025-01-15');
      expect(result).toBe('15/01/2025');
    });

    it('should format Date object to DD/MM/YYYY', () => {
      const date = new Date('2025-01-15');
      const result = formatDate(date);
      expect(result).toBe('15/01/2025');
    });

    it('should return "-" for null', () => {
      const result = formatDate(null);
      expect(result).toBe('-');
    });

    it('should return "-" for undefined', () => {
      const result = formatDate(undefined);
      expect(result).toBe('-');
    });

    it('should return "-" for invalid date string', () => {
      const result = formatDate('invalid-date');
      expect(result).toBe('-');
    });

    it('should handle edge case with empty string', () => {
      const result = formatDate('');
      expect(result).toBe('-');
    });

    it('should format date with time to DD/MM/YYYY (ignoring time)', () => {
      const result = formatDate('2025-01-15T10:30:45Z');
      expect(result).toBe('15/01/2025');
    });
  });
});

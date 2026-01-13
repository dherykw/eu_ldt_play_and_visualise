// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { DAYS_OF_WEEK, DayOfWeek } from '../../../../../src/pages/Report/utils/reports.const';

describe('reports.const', () => {
  describe('DAYS_OF_WEEK', () => {
    it('should contain all 7 days of the week', () => {
      expect(DAYS_OF_WEEK).toHaveLength(7);
    });

    it('should contain days in correct order', () => {
      expect(DAYS_OF_WEEK).toEqual(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']);
    });

    it('should be an array', () => {
      expect(Array.isArray(DAYS_OF_WEEK)).toBe(true);
    });

    it('should contain only strings', () => {
      DAYS_OF_WEEK.forEach((day) => {
        expect(typeof day).toBe('string');
      });
    });
  });

  describe('DayOfWeek type', () => {
    it('should accept valid day values', () => {
      const validDays: DayOfWeek[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
      expect(validDays).toHaveLength(7);
    });
  });
});

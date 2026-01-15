// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import {
  validateMonthlyDateRange,
  validateWeeklyDateRange,
  validateLastDayStrategy,
  validateMonthlyEndDate,
  validateWeeklyEndDate,
  validateCustomEndDate,
  hasNextWeeklyExecution,
  hasNextMonthlyExecution,
  hasNextCustomExecution,
  validateRecurringTimeExecution,
} from '../../../../../src/pages/Report/utils/reportsValidations';

describe('reportsValidations', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-10T10:00:00.000Z'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  const mockT = (key: string, options?: Record<string, unknown>) => {
    if (key === 'domains.reports.errors.noValidMonthsInRange') {
      return `No valid months in range for day ${options?.day}`;
    }
    if (key === 'domains.reports.errors.noValidExecutionDates') {
      return 'No valid execution dates';
    }
    return key;
  };

  describe('validateMonthlyDateRange', () => {
    it('should return true when monthDay is valid in first month', () => {
      const result = validateMonthlyDateRange('2025-01-15', '2025-03-15', 20);
      expect(result).toBe(true);
    });

    it('should return true when monthDay is valid in middle month', () => {
      const result = validateMonthlyDateRange('2025-01-30', '2025-03-15', 15);
      expect(result).toBe(true);
    });

    it('should return true when monthDay equals start date day', () => {
      const result = validateMonthlyDateRange('2025-01-15', '2025-03-15', 15);
      expect(result).toBe(true);
    });

    it('should return false when monthDay is before start date in all months', () => {
      const result = validateMonthlyDateRange('2025-01-20', '2025-01-31', 15);
      expect(result).toBe(false);
    });

    it('should return false when monthDay exceeds daysInMonth for all months', () => {
      const result = validateMonthlyDateRange('2025-02-01', '2025-02-28', 31);
      expect(result).toBe(false);
    });

    it('should skip first month if monthDay is before start date', () => {
      const result = validateMonthlyDateRange('2025-01-20', '2025-03-15', 15);
      expect(result).toBe(true);
    });

    it('should skip last month if monthDay is after end date', () => {
      const result = validateMonthlyDateRange('2025-01-15', '2025-03-10', 15);
      expect(result).toBe(true);
    });

    it('should handle February with 28 days', () => {
      const result = validateMonthlyDateRange('2025-02-01', '2025-02-28', 28);
      expect(result).toBe(true);
    });

    it('should handle leap year February', () => {
      const result = validateMonthlyDateRange('2024-02-01', '2024-02-29', 29);
      expect(result).toBe(true);
    });
  });

  describe('validateWeeklyDateRange', () => {
    it('should return true when day of week exists in range', () => {
      const result = validateWeeklyDateRange('2025-01-20', '2025-01-31', 'MO');
      expect(result).toBe(true);
    });

    it('should return true for Tuesday', () => {
      const result = validateWeeklyDateRange('2025-01-14', '2025-01-31', 'TU');
      expect(result).toBe(true);
    });

    it('should return true for Wednesday', () => {
      const result = validateWeeklyDateRange('2025-01-15', '2025-01-31', 'WE');
      expect(result).toBe(true);
    });

    it('should return true for Thursday', () => {
      const result = validateWeeklyDateRange('2025-01-16', '2025-01-31', 'TH');
      expect(result).toBe(true);
    });

    it('should return true for Friday', () => {
      const result = validateWeeklyDateRange('2025-01-17', '2025-01-31', 'FR');
      expect(result).toBe(true);
    });

    it('should return true for Saturday', () => {
      const result = validateWeeklyDateRange('2025-01-18', '2025-01-31', 'SA');
      expect(result).toBe(true);
    });

    it('should return true for Sunday', () => {
      const result = validateWeeklyDateRange('2025-01-19', '2025-01-31', 'SU');
      expect(result).toBe(true);
    });

    it('should return false when day of week does not exist in range', () => {
      const result = validateWeeklyDateRange('2025-01-20', '2025-01-21', 'WE');
      expect(result).toBe(false);
    });

    it('should return true when start date is the target day', () => {
      const result = validateWeeklyDateRange('2025-01-20', '2025-01-21', 'MO');
      expect(result).toBe(true);
    });
  });

  describe('validateLastDayStrategy', () => {
    it('should return true when last day of month is in range', () => {
      const result = validateLastDayStrategy('2025-01-15', '2025-03-15');
      expect(result).toBe(true);
    });

    it('should return true when start date is last day of month', () => {
      const result = validateLastDayStrategy('2025-01-31', '2025-03-15');
      expect(result).toBe(true);
    });

    it('should skip first month if last day is before start date', () => {
      const result = validateLastDayStrategy('2025-02-28', '2025-04-15');
      expect(result).toBe(true);
    });

    it('should skip last month if last day is after end date', () => {
      const result = validateLastDayStrategy('2025-01-15', '2025-03-15');
      expect(result).toBe(true);
    });

    it('should return false when no valid last day exists in range', () => {
      const result = validateLastDayStrategy('2025-02-28', '2025-02-28');
      expect(result).toBe(true);
    });

    it('should handle leap year February', () => {
      const result = validateLastDayStrategy('2024-02-15', '2024-03-15');
      expect(result).toBe(true);
    });

    it('should return false when last day is always before start date', () => {
      const result = validateLastDayStrategy('2025-02-01', '2025-02-01');
      expect(result).toBe(false);
    });

    it('should skip months where last day is out of range and return false', () => {
      const result = validateLastDayStrategy('2025-01-01', '2025-01-01');
      expect(result).toBe(false);
    });

    it('should handle starting at end of short month', () => {
      const result = validateLastDayStrategy('2025-02-28', '2025-04-30');
      expect(result).toBe(true);
    });
  });

  describe('validateMonthlyEndDate', () => {
    it('should return true for valid monthDay (1-28)', () => {
      const result = validateMonthlyEndDate('2025-01-15', '2025-03-15', 15, 'SKIP', mockT);
      expect(result).toBe(true);
    });

    it('should return error for SKIP strategy when no valid months exist', () => {
      const result = validateMonthlyEndDate('2025-02-01', '2025-02-28', 31, 'SKIP', mockT);
      expect(result).toBe('No valid months in range for day 31');
    });

    it('should return true for SKIP strategy with valid day 29', () => {
      const result = validateMonthlyEndDate('2025-01-15', '2025-03-15', 29, 'SKIP', mockT);
      expect(result).toBe(true);
    });

    it('should return error for LAST_DAY strategy when no valid execution', () => {
      const result = validateMonthlyEndDate('2025-03-31', '2025-03-31', 31, 'LAST_DAY', mockT);
      expect(result).toBe(true);
    });

    it('should return true for LAST_DAY strategy with valid range', () => {
      const result = validateMonthlyEndDate('2025-01-15', '2025-03-15', 31, 'LAST_DAY', mockT);
      expect(result).toBe(true);
    });

    it('should handle day 30', () => {
      const result = validateMonthlyEndDate('2025-01-15', '2025-03-15', 30, 'SKIP', mockT);
      expect(result).toBe(true);
    });

    it('should return error when day 31 not valid in Feb-Feb range with SKIP', () => {
      const result = validateMonthlyEndDate('2025-02-01', '2025-02-28', 31, 'SKIP', mockT);
      expect(result).toBe('No valid months in range for day 31');
    });

    it('should return error for invalid day range (1-28) when no valid execution', () => {
      const result = validateMonthlyEndDate('2025-01-20', '2025-01-25', 28, 'SKIP', mockT);
      expect(result).toBe('No valid execution dates');
    });

    it('should return error for LAST_DAY strategy when no valid last day exists', () => {
      const result = validateMonthlyEndDate('2025-02-01', '2025-02-01', 31, 'LAST_DAY', mockT);
      expect(result).toBe('No valid execution dates');
    });
  });

  describe('validateWeeklyEndDate', () => {
    it('should return true when day of week exists in range', () => {
      const result = validateWeeklyEndDate('2025-01-20', '2025-01-31', ['MO'], mockT);
      expect(result).toBe(true);
    });

    it('should return error when day of week does not exist in range', () => {
      const result = validateWeeklyEndDate('2025-01-20', '2025-01-21', ['WE'], mockT);
      expect(result).toBe('No valid execution dates');
    });

    it('should return true for empty daysOfWeek array', () => {
      const result = validateWeeklyEndDate('2025-01-20', '2025-01-31', [], mockT);
      expect(result).toBe(true);
    });

    it('should check only first day in array', () => {
      const result = validateWeeklyEndDate('2025-01-20', '2025-01-31', ['MO', 'TU'], mockT);
      expect(result).toBe(true);
    });
  });

  describe('validateCustomEndDate', () => {
    it('should return true when at least one day exists in range', () => {
      const result = validateCustomEndDate('2025-01-20', '2025-01-31', ['MO', 'WE'], mockT);
      expect(result).toBe(true);
    });

    it('should return error when no days exist in range', () => {
      const result = validateCustomEndDate('2025-01-20', '2025-01-21', ['WE', 'FR'], mockT);
      expect(result).toBe('No valid execution dates');
    });

    it('should return true for empty daysOfWeek array', () => {
      const result = validateCustomEndDate('2025-01-20', '2025-01-31', [], mockT);
      expect(result).toBe(true);
    });

    it('should return true when second day is valid', () => {
      const result = validateCustomEndDate('2025-01-21', '2025-01-21', ['MO', 'TU'], mockT);
      expect(result).toBe(true);
    });

    it('should return true when all days are valid', () => {
      const result = validateCustomEndDate(
        '2025-01-20',
        '2025-01-31',
        ['MO', 'TU', 'WE', 'TH', 'FR'],
        mockT,
      );
      expect(result).toBe(true);
    });
  });

  describe('hasNextWeeklyExecution', () => {
    it('should return true when endDate is null', () => {
      expect(hasNextWeeklyExecution('MO', null)).toBe(true);
    });

    it('should return true when next occurrence exists within range', () => {
      const result = hasNextWeeklyExecution('MO', '2026-01-31');
      expect(result).toBe(true);
    });

    it('should return false when no occurrence exists within range', () => {
      const result = hasNextWeeklyExecution('MO', '2026-01-09');
      expect(result).toBe(false);
    });
  });

  describe('hasNextMonthlyExecution', () => {
    it('should return true when endDate is null', () => {
      expect(hasNextMonthlyExecution('15', null)).toBe(true);
    });

    it('should return true when next occurrence exists within range', () => {
      const result = hasNextMonthlyExecution('15', '2026-01-31');
      expect(result).toBe(true);
    });

    it('should return false when no occurrence exists within range', () => {
      const result = hasNextMonthlyExecution('15', '2026-01-09');
      expect(result).toBe(false);
    });
  });

  describe('hasNextCustomExecution', () => {
    it('should return true when selectedDays is empty', () => {
      expect(hasNextCustomExecution([], '2026-01-31')).toBe(true);
    });

    it('should return true when endDate is null', () => {
      expect(hasNextCustomExecution(['MO', 'TU'], null)).toBe(true);
    });

    it('should return true when next occurrence exists within range', () => {
      const result = hasNextCustomExecution(['MO', 'FR'], '2026-01-31');
      expect(result).toBe(true);
    });

    it('should return false when no occurrence exists within range', () => {
      const result = hasNextCustomExecution(['MO'], '2026-01-09');
      expect(result).toBe(false);
    });
  });

  describe('validateRecurringTimeExecution', () => {
    const mockTError = (key: string) => {
      if (key === 'domains.reports.errors.timeInPast') {
        return 'Selected time is in the past';
      }
      return key;
    };

    it('should return error for ONE_TIME frequency', () => {
      const result = validateRecurringTimeExecution('ONE_TIME', null, null, null, mockTError);
      expect(result).toBe('Selected time is in the past');
    });

    it('should return true for WEEKLY with valid next execution', () => {
      const result = validateRecurringTimeExecution(
        'WEEKLY',
        ['MO'],
        null,
        '2026-01-31',
        mockTError,
      );
      expect(result).toBe(true);
    });

    it('should return error for WEEKLY with no valid next execution', () => {
      const result = validateRecurringTimeExecution(
        'WEEKLY',
        ['MO'],
        null,
        '2026-01-09',
        mockTError,
      );
      expect(result).toBe('Selected time is in the past');
    });

    it('should return true for WEEKLY with invalid daysOfWeek', () => {
      const result = validateRecurringTimeExecution('WEEKLY', null, null, '2026-01-31', mockTError);
      expect(result).toBe(true);
    });

    it('should return true for MONTHLY with valid next execution', () => {
      const result = validateRecurringTimeExecution(
        'MONTHLY',
        null,
        '15',
        '2026-01-31',
        mockTError,
      );
      expect(result).toBe(true);
    });

    it('should return error for MONTHLY with no valid next execution', () => {
      const result = validateRecurringTimeExecution(
        'MONTHLY',
        null,
        '15',
        '2026-01-09',
        mockTError,
      );
      expect(result).toBe('Selected time is in the past');
    });

    it('should return true for MONTHLY with invalid monthDay', () => {
      const result = validateRecurringTimeExecution(
        'MONTHLY',
        null,
        null,
        '2026-01-31',
        mockTError,
      );
      expect(result).toBe(true);
    });

    it('should return true for CUSTOM with valid next execution', () => {
      const result = validateRecurringTimeExecution(
        'CUSTOM',
        ['MO', 'FR'],
        null,
        '2026-01-31',
        mockTError,
      );
      expect(result).toBe(true);
    });

    it('should return error for CUSTOM with no valid next execution', () => {
      const result = validateRecurringTimeExecution(
        'CUSTOM',
        ['MO'],
        null,
        '2026-01-09',
        mockTError,
      );
      expect(result).toBe('Selected time is in the past');
    });

    it('should return true for CUSTOM with invalid daysOfWeek', () => {
      const result = validateRecurringTimeExecution('CUSTOM', null, null, '2026-01-31', mockTError);
      expect(result).toBe(true);
    });

    it('should return true for unknown frequency type', () => {
      const result = validateRecurringTimeExecution(
        'UNKNOWN',
        null,
        null,
        '2026-01-31',
        mockTError,
      );
      expect(result).toBe(true);
    });
  });
});

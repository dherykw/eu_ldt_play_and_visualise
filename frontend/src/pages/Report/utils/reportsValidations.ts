// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs from 'dayjs';
import { DAYS_OF_WEEK } from './reports.const';

export function validateMonthlyDateRange(
  startDate: string,
  endDate: string,
  monthDayNum: number,
): boolean {
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  let current = start;

  while (current.isBefore(end) || current.isSame(end, 'month')) {
    const daysInMonth = current.daysInMonth();
    const isLastMonth = current.isSame(end, 'month');
    const isFirstMonth = current.isSame(start, 'month');

    if (monthDayNum <= daysInMonth) {
      if (isFirstMonth && monthDayNum < start.date()) {
        current = current.add(1, 'month');
        continue;
      }
      if (isLastMonth && monthDayNum > end.date()) {
        current = current.add(1, 'month');
        continue;
      }
      return true;
    }
    current = current.add(1, 'month');
  }
  return false;
}

export function validateWeeklyDateRange(
  startDate: string,
  endDate: string,
  dayOfWeek: string,
): boolean {
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  const dayMap = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 0 };
  const targetDay = dayMap[dayOfWeek as keyof typeof dayMap];
  let current = start;

  while (current.isBefore(end) || current.isSame(end, 'day')) {
    if (current.day() === targetDay) {
      return true;
    }
    current = current.add(1, 'day');
  }
  return false;
}

export function validateLastDayStrategy(startDate: string, endDate: string): boolean {
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  let current = start;

  while (current.isBefore(end) || current.isSame(end, 'month')) {
    const lastDayOfMonth = current.endOf('month').date();
    const isFirstMonth = current.isSame(start, 'month');
    const isLastMonth = current.isSame(end, 'month');

    if (isFirstMonth && lastDayOfMonth < start.date()) {
      current = current.add(1, 'month');
      continue;
    }
    if (isLastMonth && lastDayOfMonth > end.date()) {
      current = current.add(1, 'month');
      continue;
    }

    return true;
  }
  return false;
}

export function validateMonthlyEndDate(
  startDate: string,
  endDate: string,
  monthDayNum: number,
  monthlyStrategy: 'SKIP' | 'LAST_DAY',
  t: (key: string, options?: Record<string, unknown>) => string,
): string | true {
  if (monthDayNum >= 29 && monthDayNum <= 31) {
    if (monthlyStrategy === 'SKIP') {
      const hasValidMonth = validateMonthlyDateRange(startDate, endDate, monthDayNum);
      if (!hasValidMonth) {
        return t('domains.reports.errors.noValidMonthsInRange', { day: monthDayNum });
      }
    } else if (monthlyStrategy === 'LAST_DAY') {
      const hasValidExecution = validateLastDayStrategy(startDate, endDate);
      if (!hasValidExecution) {
        return t('domains.reports.errors.noValidExecutionDates');
      }
    }
  } else if (monthDayNum >= 1 && monthDayNum <= 28) {
    const hasValidMonth = validateMonthlyDateRange(startDate, endDate, monthDayNum);
    if (!hasValidMonth) {
      return t('domains.reports.errors.noValidExecutionDates');
    }
  }
  return true;
}

export function validateWeeklyEndDate(
  startDate: string,
  endDate: string,
  daysOfWeek: string[],
  t: (key: string) => string,
): string | true {
  if (daysOfWeek && daysOfWeek.length > 0) {
    const hasValidDay = validateWeeklyDateRange(startDate, endDate, daysOfWeek[0]);
    if (!hasValidDay) {
      return t('domains.reports.errors.noValidExecutionDates');
    }
  }
  return true;
}

export function validateCustomEndDate(
  startDate: string,
  endDate: string,
  daysOfWeek: string[],
  t: (key: string) => string,
): string | true {
  if (daysOfWeek && daysOfWeek.length > 0) {
    const hasAnyValidDay = daysOfWeek.some((day: string) =>
      validateWeeklyDateRange(startDate, endDate, day),
    );
    if (!hasAnyValidDay) {
      return t('domains.reports.errors.noValidExecutionDates');
    }
  }
  return true;
}

export function hasNextWeeklyExecution(selectedDay: string, endDate: string | null): boolean {
  if (!endDate) return true;
  const dayIndex = DAYS_OF_WEEK.indexOf(selectedDay);
  if (dayIndex === -1) return true;
  const today = dayjs();
  let nextDate = today.add(1, 'day');

  while (nextDate.isBefore(dayjs(endDate)) || nextDate.isSame(dayjs(endDate), 'day')) {
    if (nextDate.day() === (dayIndex + 1) % 7) {
      return true;
    }
    nextDate = nextDate.add(1, 'day');
  }
  return false;
}

export function hasNextMonthlyExecution(dayOfMonth: string, endDate: string | null): boolean {
  if (!endDate) return true;
  const today = dayjs();
  let nextMonth = today.add(1, 'day');

  while (nextMonth.isBefore(dayjs(endDate)) || nextMonth.isSame(dayjs(endDate), 'day')) {
    if (nextMonth.date() === Number.parseInt(dayOfMonth, 10)) {
      return true;
    }
    nextMonth = nextMonth.add(1, 'day');
  }
  return false;
}

export function hasNextCustomExecution(selectedDays: string[], endDate: string | null): boolean {
  if (selectedDays.length === 0 || !endDate) return true;

  const selectedDayIndices = new Set(
    selectedDays.map((day: string) => (DAYS_OF_WEEK.indexOf(day) + 1) % 7),
  );

  const today = dayjs();
  let nextDate = today.add(1, 'day');

  while (nextDate.isBefore(dayjs(endDate)) || nextDate.isSame(dayjs(endDate), 'day')) {
    if (selectedDayIndices.has(nextDate.day())) {
      return true;
    }
    nextDate = nextDate.add(1, 'day');
  }
  return false;
}

interface FrequencyValidator {
  validate: (
    daysOfWeek: string[] | null,
    monthDay: string | null,
    endDate: string | null,
  ) => boolean;
}

const frequencyValidators: Record<string, FrequencyValidator> = {
  WEEKLY: {
    validate: (daysOfWeek, _monthDay, endDate) => {
      if (!daysOfWeek || !Array.isArray(daysOfWeek) || daysOfWeek.length === 0) return true;
      return hasNextWeeklyExecution(daysOfWeek[0], endDate);
    },
  },
  MONTHLY: {
    validate: (_daysOfWeek, monthDay, endDate) => {
      if (!monthDay || typeof monthDay !== 'string') return true;
      return hasNextMonthlyExecution(monthDay, endDate);
    },
  },
  CUSTOM: {
    validate: (daysOfWeek, _monthDay, endDate) => {
      if (!daysOfWeek || !Array.isArray(daysOfWeek)) return true;
      return hasNextCustomExecution(daysOfWeek, endDate);
    },
  },
};

export function validateRecurringTimeExecution(
  freqType: string,
  daysOfWeek: string[] | null,
  monthDay: string | null,
  endDate: string | null,
  t: (key: string) => string,
): string | boolean {
  if (freqType === 'ONE_TIME') {
    return t('domains.reports.errors.timeInPast');
  }

  const validator = frequencyValidators[freqType];
  const hasNext = validator ? validator.validate(daysOfWeek, monthDay, endDate) : true;

  return hasNext || t('domains.reports.errors.timeInPast');
}

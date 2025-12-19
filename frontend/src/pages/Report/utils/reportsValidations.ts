// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs from 'dayjs';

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

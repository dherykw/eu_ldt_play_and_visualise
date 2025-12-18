// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */

export interface DateRange {
  startOfDay: string;
  endOfDay: string;
}

export type ParseDateSearchResult =
  | { type: 'valid'; dateRange: DateRange }
  | { type: 'invalid' }
  | { type: 'partial' };

export function parseDateSearch(value: string): ParseDateSearchResult {
  if (!value) {
    return { type: 'partial' };
  }

  const fullDateRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const dayMonthRegex = /^(\d{2})\/(\d{2})$/;
  const dayOnlyRegex = /^(\d{2})$/;

  const fullMatch = fullDateRegex.exec(value);
  const dayMonthMatch = dayMonthRegex.exec(value);
  const dayOnlyMatch = dayOnlyRegex.exec(value);

  let day: string;
  let month: string;
  let year: string;

  if (fullMatch) {
    [, day, month, year] = fullMatch;
  } else if (dayMonthMatch) {
    [, day, month] = dayMonthMatch;
    year = new Date().getFullYear().toString();
  } else if (dayOnlyMatch) {
    [, day] = dayOnlyMatch;
    const now = new Date();
    month = String(now.getMonth() + 1).padStart(2, '0');
    year = now.getFullYear().toString();
  } else {
    const partialDateRegex = /^[\d/]*$/;
    if (!partialDateRegex.test(value)) {
      return { type: 'invalid' };
    }
    return { type: 'partial' };
  }

  const startOfDay = `${year}-${month}-${day}T00:00:00.000Z`;
  const endOfDay = `${year}-${month}-${day}T23:59:59.999Z`;

  return {
    type: 'valid',
    dateRange: { startOfDay, endOfDay },
  };
}

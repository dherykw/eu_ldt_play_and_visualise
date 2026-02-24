// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import rrule from 'rrule';

function parseRRule(rruleString: string): {
  options: Record<string, unknown>;
  dtstart: Date | null;
} | null {
  if (rruleString.trim() === '') {
    return null;
  }

  try {
    const options = rrule.RRule.parseString(rruleString);
    const dtstart = (options.dtstart as Date) ?? null;
    return { options, dtstart };
  } catch {
    return null;
  }
}

function handleOneTimeReport(
  nextRunDateUtc: Date | null,
  currentDateUtc: Date,
  dtstart: Date | null,
  lastRunDateUtc: Date | null | undefined
): Date | null {
  if (lastRunDateUtc && dtstart) {
    if (lastRunDateUtc.getTime() >= dtstart.getTime()) {
      return null;
    }
  }

  if (nextRunDateUtc !== null) {
    return nextRunDateUtc.getTime() > currentDateUtc.getTime()
      ? nextRunDateUtc
      : null;
  }
  return dtstart;
}

function calculateSearchFromDate(
  currentDateUtc: Date,
  nextRunDateUtc: Date | null
): Date {
  if (nextRunDateUtc && nextRunDateUtc.getTime() > currentDateUtc.getTime()) {
    return nextRunDateUtc;
  }
  return currentDateUtc;
}

function shouldIncludeExactDate(
  nextRunDateUtc: Date | null,
  searchFromDate: Date,
  currentDateUtc: Date
): boolean {
  if (nextRunDateUtc === null) {
    return false;
  }

  if (
    searchFromDate.getTime() === nextRunDateUtc.getTime() &&
    nextRunDateUtc.getTime() > currentDateUtc.getTime()
  ) {
    return true;
  }

  return false;
}

export const calculateNextRun = (
  rruleString: string,
  currentDateUtc: Date,
  nextRunDateUtc: Date | null,
  lastRunDateUtc?: Date | null
): Date | null => {
  const parsed = parseRRule(rruleString);
  if (!parsed) {
    return null;
  }

  const { options } = parsed;

  // Handle one-time reports
  if (rruleString.toUpperCase().includes('COUNT=1')) {
    return handleOneTimeReport(
      nextRunDateUtc,
      currentDateUtc,
      parsed.dtstart,
      lastRunDateUtc
    );
  }

  const searchFromDate = calculateSearchFromDate(
    currentDateUtc,
    nextRunDateUtc
  );
  const rule = new rrule.RRule(options);
  const includeExact = shouldIncludeExactDate(
    nextRunDateUtc,
    searchFromDate,
    currentDateUtc
  );

  return rule.after(searchFromDate, includeExact);
};

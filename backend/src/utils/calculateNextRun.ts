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
  dtstart: Date | null
): Date | null {
  if (nextRunDateUtc !== null) {
    return nextRunDateUtc.getTime() > currentDateUtc.getTime()
      ? nextRunDateUtc
      : null;
  }
  return dtstart;
}

function createBaseUtc(currentDateUtc: Date): Date {
  return new Date(
    Date.UTC(
      currentDateUtc.getUTCFullYear(),
      currentDateUtc.getUTCMonth(),
      currentDateUtc.getUTCDate(),
      currentDateUtc.getUTCHours(),
      currentDateUtc.getUTCMinutes(),
      currentDateUtc.getUTCSeconds()
    )
  );
}

function calculateSearchFromDate(
  baseUtc: Date,
  nextRunDateUtc: Date | null
): Date {
  const dates = [baseUtc];
  if (nextRunDateUtc) {
    dates.push(nextRunDateUtc);
  }
  return new Date(Math.max(...dates.map((d) => d?.getTime() ?? 0)));
}

function shouldIncludeExactDate(
  nextRunDateUtc: Date | null,
  searchFromDate: Date,
  baseUtc: Date
): boolean {
  return (
    nextRunDateUtc !== null &&
    searchFromDate.getTime() > baseUtc.getTime() &&
    searchFromDate.getUTCDate() === baseUtc.getUTCDate() &&
    searchFromDate.getUTCMonth() === baseUtc.getUTCMonth() &&
    searchFromDate.getUTCFullYear() === baseUtc.getUTCFullYear()
  );
}

function areDatesOnSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getUTCFullYear() === date2.getUTCFullYear() &&
    date1.getUTCMonth() === date2.getUTCMonth() &&
    date1.getUTCDate() === date2.getUTCDate()
  );
}

function isDtstartValidOccurrence(rule: rrule.RRule, dtstart: Date): boolean {
  const beforeDtstart = new Date(dtstart.getTime() - 1);
  const dtstartCheck = rule.after(beforeDtstart, false);
  return dtstartCheck !== null && dtstartCheck.getTime() === dtstart.getTime();
}

function handleDtstartWhenValidOccurrence(
  rule: rrule.RRule,
  dtstart: Date,
  baseUtc: Date
): Date {
  if (areDatesOnSameDay(dtstart, baseUtc)) {
    return dtstart;
  }

  const afterDtstart = rule.after(dtstart, false);
  return afterDtstart ?? dtstart;
}

function shouldUseDtstartAsFallback(
  dtstart: Date,
  nextOccurrence: Date
): boolean {
  return dtstart.getUTCDate() !== nextOccurrence.getUTCDate();
}

function handleDtstartAfterBase(
  rule: rrule.RRule,
  dtstart: Date,
  baseUtc: Date,
  nextOccurrence: Date
): Date | null {
  if (isDtstartValidOccurrence(rule, dtstart)) {
    return handleDtstartWhenValidOccurrence(rule, dtstart, baseUtc);
  }

  if (
    dtstart.getTime() < nextOccurrence.getTime() &&
    shouldUseDtstartAsFallback(dtstart, nextOccurrence)
  ) {
    return dtstart;
  }

  return null;
}

function handleDtstartBeforeNextOccurrence(
  dtstart: Date,
  nextOccurrence: Date
): Date | null {
  if (shouldUseDtstartAsFallback(dtstart, nextOccurrence)) {
    return dtstart;
  }
  return null;
}

export const calculateNextRun = (
  rruleString: string,
  currentDateUtc: Date,
  nextRunDateUtc: Date | null
): Date | null => {
  const parsed = parseRRule(rruleString);
  if (!parsed) {
    return null;
  }

  const { options, dtstart } = parsed;

  // Handle one-time reports
  if (rruleString.toUpperCase().includes('COUNT=1')) {
    return handleOneTimeReport(nextRunDateUtc, currentDateUtc, dtstart);
  }

  const baseUtc = createBaseUtc(currentDateUtc);
  const searchFromDate = calculateSearchFromDate(baseUtc, nextRunDateUtc);
  const rule = new rrule.RRule(options);
  const includeExact = shouldIncludeExactDate(
    nextRunDateUtc,
    searchFromDate,
    baseUtc
  );
  const nextOccurrence = rule.after(searchFromDate, includeExact);

  if (!nextOccurrence && dtstart && dtstart.getTime() > baseUtc.getTime()) {
    return dtstart;
  }

  if (
    nextOccurrence &&
    dtstart &&
    nextRunDateUtc === null &&
    dtstart.getTime() > baseUtc.getTime()
  ) {
    const dtstartResult = handleDtstartAfterBase(
      rule,
      dtstart,
      baseUtc,
      nextOccurrence
    );
    if (dtstartResult) {
      return dtstartResult;
    }

    if (dtstart.getTime() < nextOccurrence.getTime()) {
      const fallbackResult = handleDtstartBeforeNextOccurrence(
        dtstart,
        nextOccurrence
      );
      if (fallbackResult) {
        return fallbackResult;
      }
    }
  }

  return nextOccurrence;
};

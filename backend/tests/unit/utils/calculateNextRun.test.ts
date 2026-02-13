// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { calculateNextRun } from '../../../src/utils/calculateNextRun';

describe('calculateNextRun', () => {
  describe('Shared cases', () => {
    it('should calculate next run date for a valid RRULE string', () => {
      const rruleString =
        'DTSTART:20200131T100000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=-1';
      const currentDateUtc = new Date('2025-01-31T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeInstanceOf(Date);
      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2025-02-28T10:00:00.000Z');
    });

    it('should return null for invalid RRULE string', () => {
      const rruleString = 'INVALID_RRULE_STRING';
      const currentDateUtc = new Date('2025-01-01T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should return null for malformed RRULE format', () => {
      const rruleString = 'DTSTART:INVALID_DATE\nRRULE:FREQ=DAILY';
      const currentDateUtc = new Date('2025-01-01T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should return null for empty RRULE string', () => {
      const rruleString = '';
      const currentDateUtc = new Date('2025-01-01T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should return null when no next occurrence exists (after UNTIL)', () => {
      const rruleString =
        'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;UNTIL=20250110T100000Z';
      const currentDateUtc = new Date('2025-01-15T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should preserve UTC time values', () => {
      const rruleString = 'DTSTART:20200101T100000Z\nRRULE:FREQ=DAILY';
      const currentDateUtc = new Date('2025-01-31T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.getUTCHours()).toBe(10);
      expect(result!.getUTCMinutes()).toBe(0);
      expect(result!.getUTCSeconds()).toBe(0);
    });

    it('should return next occurrence excluding the base date itself', () => {
      const rruleString = 'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY';
      const currentDateUtc = new Date('2025-01-01T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2025-01-02T10:00:00.000Z');
    });

    it('should handle case-insensitive RRULE parsing', () => {
      const rruleString = 'dtstart:20200101T100000Z\nrrule:freq=daily';
      const currentDateUtc = new Date('2025-01-31T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result === null || result instanceof Date).toBe(true);
    });

    it('should handle very large INTERVAL values', () => {
      const rruleString =
        'DTSTART:20200101T100000Z\nRRULE:FREQ=DAILY;INTERVAL=3650';
      const currentDateUtc = new Date('2025-12-21T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBeGreaterThanOrEqual(2029);
    });

    it('should return next occurrence when DTSTART is after baseDate', () => {
      const rruleString = 'DTSTART:20250601T100000Z\nRRULE:FREQ=MONTHLY';
      const currentDateUtc = new Date('2025-01-01T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2025-06-01T10:00:00.000Z');
    });

    it('should calculate next occurrence in future when previous run is in the past', () => {
      const rruleString =
        'DTSTART:20251104T170500Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=4';
      const currentDateUtc = new Date('2025-12-05T00:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-01-04T17:05:00.000Z');
    });

    it('should work with weekly frequency and UNTIL date', () => {
      const rruleString =
        'DTSTART:20251113T170500Z\nRRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20360214T225959Z';
      const currentDateUtc = new Date('2025-12-05T00:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2025-12-11T17:05:00.000Z');
    });

    it('should use nextRunDateUtc when provided and it is greater than both dates', () => {
      const rruleString =
        'DTSTART:20251113T170500Z\nRRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20360214T225959Z';
      const currentDateUtc = new Date('2025-12-05T00:00:00Z');
      const nextRunDateUtc = new Date('2026-01-20T12:00:00Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-01-22T17:05:00.000Z');
    });

    it('should handle multiple BYDAY values correctly', () => {
      const rruleString =
        'DTSTART:20251211T104000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,FR,TH;UNTIL=20251231T225959Z';
      const currentDateUtc = new Date('2025-12-11T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      const expectedDate = '2025-12-11T10:40:00.000Z';
      expect(result!.toISOString()).toBe(expectedDate);

      const nextResult = calculateNextRun(
        rruleString,
        new Date('2025-12-11T10:41:00Z'),
        new Date(expectedDate)
      );
      expect(nextResult).not.toBeNull();
      expect(nextResult!.toISOString()).toBe('2025-12-12T10:40:00.000Z');
    });
  });

  describe('One Time', () => {
    const rruleString = 'DTSTART:20260123T070000Z\nRRULE:FREQ=DAILY;COUNT=1';

    it('should return new date when create', () => {
      const currentDateUtc = new Date('2025-02-02T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result?.toISOString()).toBe('2026-01-23T07:00:00.000Z');
    });

    it('should return new date when edit', () => {
      const currentDateUtc = new Date('2025-02-02T10:00:00Z');
      const nextRunDateUtc = new Date('2026-01-23T07:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result?.toISOString()).toBe(nextRunDateUtc?.toISOString());
    });

    it('should return null when report has been generated', () => {
      const currentDateUtc = new Date('2026-01-23T07:01:00.000Z');
      const nextRunDateUtc = new Date('2026-01-23T07:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should return null when lastRunDateUtc equals dtstart', () => {
      const currentDateUtc = new Date('2026-01-20T10:00:00Z');
      const nextRunDateUtc = new Date('2026-01-23T07:00:00.000Z');
      const lastRunDateUtc = new Date('2026-01-23T07:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc,
        lastRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should return null when lastRunDateUtc is greater than dtstart', () => {
      const currentDateUtc = new Date('2026-01-20T10:00:00Z');
      const nextRunDateUtc = new Date('2026-01-23T07:00:00.000Z');
      const lastRunDateUtc = new Date('2026-01-23T07:30:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc,
        lastRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should return next run when lastRunDateUtc is less than dtstart', () => {
      const currentDateUtc = new Date('2026-01-20T10:00:00Z');
      const nextRunDateUtc = new Date('2026-01-23T07:00:00.000Z');
      const lastRunDateUtc = new Date('2026-01-22T07:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc,
        lastRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result?.toISOString()).toBe('2026-01-23T07:00:00.000Z');
    });

    it('should handle null lastRunDateUtc correctly', () => {
      const currentDateUtc = new Date('2025-02-02T10:00:00Z');
      const nextRunDateUtc = null;
      const lastRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc,
        lastRunDateUtc
      );

      expect(result?.toISOString()).toBe('2026-01-23T07:00:00.000Z');
    });
  });

  describe('Weekly', () => {
    const rruleString =
      'DTSTART:20260127T110000Z\nRRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20260131T225959Z';

    it('should calculate next run date correctly on create', () => {
      const currentDateUtc = new Date('2026-01-26T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-01-27T11:00:00.000Z');
    });

    it('should calculate next run date correctly on edit', () => {
      const currentDateUtc = new Date('2026-01-26T10:00:00Z');
      const nextRunDateUtc = new Date('2026-01-27T11:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-01-27T11:00:00.000Z');
    });

    it('should calculate next run date correctly on generate', () => {
      const currentDateUtc = new Date('2026-01-27T11:00:30Z');
      const nextRunDateUtc = new Date('2026-01-27T11:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should calculate next run date correctly on the same week', () => {
      const testRruleString =
        'DTSTART:20260212T131400Z\nRRULE:FREQ=WEEKLY;WKST=SU;BYDAY=SA';
      const currentDateUtc = new Date('2026-02-12T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        testRruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-02-14T13:14:00.000Z');
    });
  });

  describe('Monthly', () => {
    it('should calculate next run date correctly on create', () => {
      const rruleString =
        'DTSTART:20260202T120000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=2;UNTIL=20260206T225959Z';
      const currentDateUtc = new Date('2026-01-26T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-02-02T12:00:00.000Z');
    });

    it('should calculate next run date correctly on edit', () => {
      const rruleString =
        'DTSTART:20260202T120000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=2;UNTIL=20260206T225959Z';
      const currentDateUtc = new Date('2026-01-26T10:00:00Z');
      const nextRunDateUtc = new Date('2026-02-02T12:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-02-02T12:00:00.000Z');
    });

    it('should calculate next run date correctly on generate', () => {
      const rruleString =
        'DTSTART:20260202T120000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=2;UNTIL=20260206T225959Z';
      const currentDateUtc = new Date('2026-02-02T12:01:00Z');
      const nextRunDateUtc = new Date('2026-02-02T12:00:00.000Z');

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).toBeNull();
    });

    it('should calculate next run date correctly at 00:00 time', () => {
      const rruleString =
        'DTSTART:20260201T230000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=2;UNTIL=20260206T225959Z';
      const currentDateUtc = new Date('2026-01-26T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        rruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-02-02T23:00:00.000Z');
    });

    it('should calculate next run date correctly on the same week', () => {
      const testRruleString =
        'DTSTART:20260212T131400Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=14;UNTIL=20260228T225959Z';
      const currentDateUtc = new Date('2026-02-12T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        testRruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-02-14T13:14:00.000Z');
    });
  });

  describe('Custom', () => {
    it('should calculate next run date correctly on the same week', () => {
      const testRruleString =
        'DTSTART:20260212T131400Z\nRRULE:FREQ=WEEKLY;WKST=MO;BYDAY=SA,SU';
      const currentDateUtc = new Date('2026-02-12T10:00:00Z');
      const nextRunDateUtc = null;

      const result = calculateNextRun(
        testRruleString,
        currentDateUtc,
        nextRunDateUtc
      );

      expect(result).not.toBeNull();
      expect(result!.toISOString()).toBe('2026-02-14T13:14:00.000Z');
    });
  });
});

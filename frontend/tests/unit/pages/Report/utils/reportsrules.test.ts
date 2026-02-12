// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Paez
 */
import { parseRRULE, generateRRULE } from '../../../../../src/pages/Report/utils/reportsRules';

describe('reportsUtils', () => {
  describe('Generate and parse rrule', () => {
    it('should work with One Time frequency', () => {
      const testData = {
        frecuency: {
          freqType: 'ONE_TIME' as const,
          startDate: '2026-02-13T23:00:00.000Z',
          endDate: null,
          time: '2026-02-14T13:14:00.000Z',
          daysOfWeek: [],
          monthDay: '',
          monthlyStrategy: 'SKIP' as const,
        },
        rrule: 'DTSTART:20260214T131400Z\nRRULE:FREQ=DAILY;COUNT=1',
      };

      const rrule = generateRRULE(testData.frecuency);
      const parsed = parseRRULE(rrule);

      expect(rrule).toBe(testData.rrule);
      expect(parsed).toEqual(testData.frecuency);
    });

    it('should work with WEEKLY frequency with end date', () => {
      const testData = {
        frecuency: {
          freqType: 'WEEKLY' as const,
          startDate: '2026-02-13T23:00:00.000Z',
          endDate: '2026-02-27T23:00:00.000Z',
          time: '2026-02-14T13:14:00.000Z',
          daysOfWeek: ['WE'],
          monthDay: '',
          monthlyStrategy: 'SKIP' as const,
        },
        rrule:
          'DTSTART:20260214T131400Z\nRRULE:FREQ=WEEKLY;WKST=SU;BYDAY=WE;UNTIL=20260228T225959Z',
      };

      const rrule = generateRRULE(testData.frecuency);
      const parsed = parseRRULE(rrule);

      expect(rrule).toBe(testData.rrule);
      expect(parsed).toEqual(testData.frecuency);
    });

    it('should work with MONTHLY frequency with end date and LAST_DAY', () => {
      const testData = {
        frecuency: {
          freqType: 'MONTHLY' as const,
          startDate: '2026-02-13T23:00:00.000Z',
          endDate: '2026-05-30T22:00:00.000Z',
          time: '2026-02-14T13:14:00.000Z',
          daysOfWeek: [],
          monthDay: '31',
          monthlyStrategy: 'LAST_DAY' as const,
        },
        rrule: 'DTSTART:20260214T131400Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=-1;UNTIL=20260531T215959Z',
      };

      const rrule = generateRRULE(testData.frecuency);
      const parsed = parseRRULE(rrule);

      expect(rrule).toBe(testData.rrule);
      expect(parsed).toEqual(testData.frecuency);
    });

    it('should work with MONTHLY frequency with LAST_DAY and no end date', () => {
      const testData = {
        frecuency: {
          freqType: 'MONTHLY' as const,
          startDate: '2026-02-13T23:00:00.000Z',
          endDate: null,
          time: '2026-02-14T13:14:00.000Z',
          daysOfWeek: [],
          monthDay: '31',
          monthlyStrategy: 'LAST_DAY' as const,
        },
        rrule: 'DTSTART:20260214T131400Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=-1',
      };

      const rrule = generateRRULE(testData.frecuency);
      const parsed = parseRRULE(rrule);

      expect(rrule).toBe(testData.rrule);
      expect(parsed).toEqual(testData.frecuency);
    });

    it('should work with MONTHLY frequency without LAST_DAY and end date', () => {
      const testData = {
        frecuency: {
          freqType: 'MONTHLY' as const,
          startDate: '2026-02-13T23:00:00.000Z',
          endDate: '2026-06-29T22:00:00.000Z',
          time: '2026-02-14T13:14:00.000Z',
          daysOfWeek: [],
          monthDay: '14',
          monthlyStrategy: 'SKIP' as const,
        },
        rrule: 'DTSTART:20260214T131400Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=14;UNTIL=20260630T215959Z',
      };

      const rrule = generateRRULE(testData.frecuency);
      const parsed = parseRRULE(rrule);

      expect(rrule).toBe(testData.rrule);
      expect(parsed).toEqual(testData.frecuency);
    });

    it('should work with MONTHLY frequency without LAST_DAY nor end date', () => {
      const testData = {
        frecuency: {
          freqType: 'MONTHLY' as const,
          startDate: '2026-02-13T23:00:00.000Z',
          endDate: null,
          time: '2026-02-14T13:14:00.000Z',
          daysOfWeek: [],
          monthDay: '14',
          monthlyStrategy: 'SKIP' as const,
        },
        rrule: 'DTSTART:20260214T131400Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=14',
      };

      const rrule = generateRRULE(testData.frecuency);
      const parsed = parseRRULE(rrule);

      expect(rrule).toBe(testData.rrule);
      expect(parsed).toEqual(testData.frecuency);
    });

    it('should work with CUSTOM frequency and end date', () => {
      const testData = {
        frecuency: {
          freqType: 'CUSTOM' as const,
          startDate: '2026-02-13T23:00:00.000Z',
          endDate: '2026-02-27T23:00:00.000Z',
          time: '2026-02-14T13:14:00.000Z',
          daysOfWeek: ['SA', 'SU'],
          monthDay: '',
          monthlyStrategy: 'SKIP' as const,
        },
        rrule:
          'DTSTART:20260214T131400Z\nRRULE:FREQ=WEEKLY;WKST=MO;BYDAY=SA,SU;UNTIL=20260228T225959Z',
      };

      const rrule = generateRRULE(testData.frecuency);
      const parsed = parseRRULE(rrule);

      expect(rrule).toBe(testData.rrule);
      expect(parsed).toEqual(testData.frecuency);
    });
  });

  describe('edge cases', () => {
    it('should return null with empty RRULE', () => {
      const rrule = '';
      const parsed = parseRRULE(rrule);

      expect(parsed).toBeNull();
    });

    it('should return null when RRULE line is missing', () => {
      const rrule = 'DTSTART:20260214T131400Z';
      const parsed = parseRRULE(rrule);

      expect(parsed).toBeNull();
    });

    it('should return null for unsupported RRULE pattern', () => {
      const rrule = 'DTSTART:20260214T131400Z\nRRULE:FREQ=YEARLY;BYMONTH=2';
      const parsed = parseRRULE(rrule);

      expect(parsed).toBeNull();
    });
  });
});

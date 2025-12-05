// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs from 'dayjs';
import validateTimeNotInPast from '../../../../../src/components/Forms/validations/validateTimeNotInPast';

describe('validateTimeNotInPast', () => {
  describe('Valid cases', () => {
    it('should return true when time is null', () => {
      expect(validateTimeNotInPast(null, dayjs())).toBe(true);
    });

    it('should return true when time is undefined', () => {
      expect(validateTimeNotInPast(undefined, dayjs())).toBe(true);
    });

    it('should return true when date is null', () => {
      const futureTime = dayjs().add(1, 'hour');
      expect(validateTimeNotInPast(futureTime, null)).toBe(true);
    });

    it('should return true when date is undefined', () => {
      const futureTime = dayjs().add(1, 'hour');
      expect(validateTimeNotInPast(futureTime, undefined)).toBe(true);
    });

    it('should return true when date is in the future', () => {
      const futureDate = dayjs().add(1, 'day');
      const anyTime = dayjs().subtract(2, 'hours');
      expect(validateTimeNotInPast(anyTime, futureDate)).toBe(true);
    });

    it('should return true when time is in the future for today', () => {
      const today = dayjs();
      const futureTime = dayjs().add(1, 'hour');
      expect(validateTimeNotInPast(futureTime, today)).toBe(true);
    });

    it('should return true when time is current time for today', () => {
      const now = dayjs();
      expect(validateTimeNotInPast(now, now)).toBe(true);
    });

    it('should return true when time string is in the future for today', () => {
      const today = dayjs().format('YYYY-MM-DD');
      const futureTime = dayjs().add(2, 'hours').toISOString();
      expect(validateTimeNotInPast(futureTime, today)).toBe(true);
    });
  });

  describe('Invalid cases (time in the past)', () => {
    it('should return false when time is in the past for today', () => {
      const today = dayjs();
      const pastTime = dayjs().subtract(1, 'hour');
      expect(validateTimeNotInPast(pastTime, today)).toBe(false);
    });

    it('should return false when time is 30 minutes in the past', () => {
      const today = dayjs();
      const pastTime = dayjs().subtract(30, 'minutes');
      expect(validateTimeNotInPast(pastTime, today)).toBe(false);
    });

    it('should return false when time string is in the past for today', () => {
      const today = dayjs().format('YYYY-MM-DD');
      const pastTime = dayjs().subtract(2, 'hours').toISOString();
      expect(validateTimeNotInPast(pastTime, today)).toBe(false);
    });
  });

  describe('Edge cases', () => {
    it('should handle date as string format', () => {
      const futureDateStr = dayjs().add(1, 'day').format('YYYY-MM-DD');
      const pastTime = dayjs().subtract(1, 'hour');
      expect(validateTimeNotInPast(pastTime, futureDateStr)).toBe(true);
    });

    it('should handle time as string format', () => {
      const today = dayjs();
      const futureTimeStr = dayjs().add(1, 'hour').toISOString();
      expect(validateTimeNotInPast(futureTimeStr, today)).toBe(true);
    });

    it('should handle both time and date as strings', () => {
      const todayStr = dayjs().format('YYYY-MM-DD');
      const futureTimeStr = dayjs().add(1, 'hour').toISOString();
      expect(validateTimeNotInPast(futureTimeStr, todayStr)).toBe(true);
    });

    it('should handle date in ISO format', () => {
      const futureDate = dayjs().add(2, 'days').toISOString();
      const time = dayjs().subtract(3, 'hours');
      expect(validateTimeNotInPast(time, futureDate)).toBe(true);
    });

    it('should return true for both null', () => {
      expect(validateTimeNotInPast(null, null)).toBe(true);
    });

    it('should return true for both undefined', () => {
      expect(validateTimeNotInPast(undefined, undefined)).toBe(true);
    });
  });
});

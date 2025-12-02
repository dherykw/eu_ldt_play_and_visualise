// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs, { Dayjs } from 'dayjs';

function validateTimeNotInPast(
  time: string | Dayjs | null | undefined,
  date: string | Dayjs | null | undefined,
): boolean {
  if (!time || !date) {
    return true;
  }

  const dateObj = dayjs(date);
  const isToday = dateObj.isSame(dayjs(), 'day');

  if (!isToday) {
    return true;
  }

  const timeObj = dayjs(time);
  const now = dayjs();

  const selectedDateTime = dateObj.hour(timeObj.hour()).minute(timeObj.minute()).second(0);

  return !selectedDateTime.isBefore(now, 'minute');
}

export default validateTimeNotInPast;

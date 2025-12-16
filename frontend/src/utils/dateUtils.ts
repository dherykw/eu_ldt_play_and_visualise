// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const formatted = dayjs.utc(date).local().format('DD/MM/YYYY  HH:mm:ss');
    return formatted === 'Invalid Date' ? '-' : formatted;
  } catch {
    return '-';
  }
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const formatted = dayjs(date).format('DD/MM/YYYY');
    return formatted === 'Invalid Date' ? '-' : formatted;
  } catch {
    return '-';
  }
}

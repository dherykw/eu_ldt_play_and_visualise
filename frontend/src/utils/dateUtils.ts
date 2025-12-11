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
    return dayjs.utc(date).local().format('DD/MM/YYYY  HH:mm:ss');
  } catch {
    return '-';
  }
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  try {
    return dayjs(date).format('DD/MM/YYYY');
  } catch {
    return '-';
  }
}

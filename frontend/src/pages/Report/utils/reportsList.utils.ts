// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { parseRRULE } from './reportsUtils';
import type { ReportsModel } from '../../../models/reports.model';

export function getFrequencyLabel(record: ReportsModel, t: (key: string) => string): string {
  if (!record.frecuency) return '-';
  try {
    const parsed = parseRRULE(record.frecuency);
    const freqTypeMap: Record<string, string> = {
      ONE_TIME: 'oneTime',
      WEEKLY: 'weekly',
      MONTHLY: 'monthly',
      CUSTOM: 'custom',
    };
    const freqTypeKey = freqTypeMap[parsed.freqType];
    return freqTypeKey ? t(`domains.reports.frequency.${freqTypeKey}`) : '-';
  } catch {
    return '-';
  }
}

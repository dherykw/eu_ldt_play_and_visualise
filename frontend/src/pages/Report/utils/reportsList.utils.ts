// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { parseRRULE } from './reportsRules';
import type { ReportsModel } from '../../../models/reports.model';

export function getFrequencyLabel(record: ReportsModel, t: (key: string) => string): string {
  if (!record.frecuency) return '-';
  const parsed = parseRRULE(record.frecuency);
  if (!parsed) return '-';

  const freqTypeMap: Record<string, string> = {
    ONE_TIME: 'oneTime',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
    CUSTOM: 'custom',
  };
  const freqTypeKey = freqTypeMap[parsed.freqType];
  return freqTypeKey ? t(`domains.reports.frequency.${freqTypeKey}`) : '-';
}

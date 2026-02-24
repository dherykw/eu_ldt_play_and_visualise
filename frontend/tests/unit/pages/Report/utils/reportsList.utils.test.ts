// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import { getFrequencyLabel } from '../../../../../src/pages/Report/utils/reportsList.utils';
import type { ReportsModel } from '../../../../../src/models/reports.model';

const createMockRecord = (frecuency: string = ''): ReportsModel => ({
  id: 'report-1',
  name: 'Test Report',
  description: '',
  map_id: 'map-1',
  owner_id: 'owner-1',
  scope: 'PRIVATE',
  frecuency,
  layers: [],
  plots: [],
  instances: 0,
});

describe('reportsList.utils', () => {
  const mockT = jest.fn((key: string) => key);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getFrequencyLabel', () => {
    it('should return "-" when frecuency is empty', () => {
      const record = createMockRecord();

      const result = getFrequencyLabel(record, mockT);

      expect(result).toBe('-');
    });

    it('should return "-" when frecuency is undefined', () => {
      const record = {
        id: 'report-1',
        name: 'Test Report',
        description: '',
        map_id: 'map-1',
        owner_id: 'owner-1',
        scope: 'PRIVATE' as const,
        layers: [],
        plots: [],
        instances: 0,
        frecuency: undefined,
      } as unknown as ReportsModel;

      const result = getFrequencyLabel(record, mockT);

      expect(result).toBe('-');
    });

    it('should return translated label for ONE_TIME frequency', () => {
      const record = createMockRecord('DTSTART:20260212T100000Z\nRRULE:FREQ=DAILY;COUNT=1');

      const result = getFrequencyLabel(record, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.oneTime');
      expect(result).toBe('domains.reports.frequency.oneTime');
    });

    it('should return translated label for WEEKLY frequency', () => {
      const record = createMockRecord(
        'DTSTART:20260212T100000Z\nRRULE:FREQ=WEEKLY;WKST=SU;BYDAY=MO',
      );

      const result = getFrequencyLabel(record, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.weekly');
      expect(result).toBe('domains.reports.frequency.weekly');
    });

    it('should return translated label for MONTHLY frequency', () => {
      const record = createMockRecord('DTSTART:20260212T100000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=1');

      const result = getFrequencyLabel(record, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.monthly');
      expect(result).toBe('domains.reports.frequency.monthly');
    });

    it('should return translated label for CUSTOM frequency', () => {
      const record = createMockRecord(
        'DTSTART:20260212T100000Z\nRRULE:FREQ=WEEKLY;WKST=MO;BYDAY=MO',
      );

      const result = getFrequencyLabel(record, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.custom');
      expect(result).toBe('domains.reports.frequency.custom');
    });

    it('should return "-" for unknown frequency type', () => {
      const record = createMockRecord('DTSTART:20260212T100000Z\nRRULE:FREQ=YEARLY');

      const result = getFrequencyLabel(record, mockT);

      expect(result).toBe('-');
    });

    it('should return "-" when parseRRULE returns null for invalid format', () => {
      const record = createMockRecord('INVALID_FORMAT');

      const result = getFrequencyLabel(record, mockT);

      expect(result).toBe('-');
    });

    it('should not call translation function when frecuency is empty', () => {
      const record = createMockRecord();

      getFrequencyLabel(record, mockT);

      expect(mockT).not.toHaveBeenCalled();
    });
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { getFrequencyLabel } from '../../../../../src/pages/Report/utils/reportsList.utils';
import * as reportsUtils from '../../../../../src/pages/Report/utils/reportsUtils';
import type { ReportsModel } from '../../../../../src/models/reports.model';

jest.mock('../../../../../src/pages/Report/utils/reportsUtils');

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
      const record = createMockRecord('FREQ=ONE_TIME');

      (reportsUtils.parseRRULE as jest.Mock).mockReturnValue({ freqType: 'ONE_TIME' });

      const result = getFrequencyLabel(record, mockT);

      expect(reportsUtils.parseRRULE).toHaveBeenCalledWith('FREQ=ONE_TIME');
      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.oneTime');
      expect(result).toBe('domains.reports.frequency.oneTime');
    });

    it('should return translated label for WEEKLY frequency', () => {
      const record = createMockRecord('FREQ=WEEKLY;BYDAY=MO');

      (reportsUtils.parseRRULE as jest.Mock).mockReturnValue({ freqType: 'WEEKLY' });

      const result = getFrequencyLabel(record, mockT);

      expect(reportsUtils.parseRRULE).toHaveBeenCalledWith('FREQ=WEEKLY;BYDAY=MO');
      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.weekly');
      expect(result).toBe('domains.reports.frequency.weekly');
    });

    it('should return translated label for MONTHLY frequency', () => {
      const record = createMockRecord('FREQ=MONTHLY;BYMONTHDAY=1');

      (reportsUtils.parseRRULE as jest.Mock).mockReturnValue({ freqType: 'MONTHLY' });

      const result = getFrequencyLabel(record, mockT);

      expect(reportsUtils.parseRRULE).toHaveBeenCalledWith('FREQ=MONTHLY;BYMONTHDAY=1');
      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.monthly');
      expect(result).toBe('domains.reports.frequency.monthly');
    });

    it('should return translated label for CUSTOM frequency', () => {
      const record = createMockRecord('FREQ=DAILY;INTERVAL=2');

      (reportsUtils.parseRRULE as jest.Mock).mockReturnValue({ freqType: 'CUSTOM' });

      const result = getFrequencyLabel(record, mockT);

      expect(reportsUtils.parseRRULE).toHaveBeenCalledWith('FREQ=DAILY;INTERVAL=2');
      expect(mockT).toHaveBeenCalledWith('domains.reports.frequency.custom');
      expect(result).toBe('domains.reports.frequency.custom');
    });

    it('should return "-" for unknown frequency type', () => {
      const record = createMockRecord('FREQ=UNKNOWN');

      (reportsUtils.parseRRULE as jest.Mock).mockReturnValue({ freqType: 'UNKNOWN' });

      const result = getFrequencyLabel(record, mockT);

      expect(reportsUtils.parseRRULE).toHaveBeenCalledWith('FREQ=UNKNOWN');
      expect(result).toBe('-');
    });

    it('should return "-" when parseRRULE throws an error', () => {
      const record = createMockRecord('INVALID_FORMAT');

      (reportsUtils.parseRRULE as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid RRULE format');
      });

      const result = getFrequencyLabel(record, mockT);

      expect(reportsUtils.parseRRULE).toHaveBeenCalledWith('INVALID_FORMAT');
      expect(result).toBe('-');
    });

    it('should not call translation function when frecuency is empty', () => {
      const record = createMockRecord();

      getFrequencyLabel(record, mockT);

      expect(mockT).not.toHaveBeenCalled();
    });
  });
});

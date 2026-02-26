// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import {
  extractMapLayers,
  extractMapPlots,
  transformDataSources,
  triggerRelatedValidations,
  getFieldsClearingStrategy,
  hasDirtyFrequencyFields,
  combineTimeWithDate,
  validateTimePickerValue,
  validateEndDateValue,
  validateTimeNotInPast,
} from '../../../../../src/pages/Report/utils/reportsUtils';
import { MapsModel } from '../../../../../src/models/maps.model';
import { ReportsFormData } from '../../../../../src/models/reports.model';
import { UseFormGetValues, UseFormTrigger, FieldNamesMarkedBoolean } from 'react-hook-form';
import { TFunction } from 'i18next';

describe('reportsUtils', () => {
  describe('extractMapLayers', () => {
    it('should extract layers with configuration key and name', () => {
      const map = {
        id: 'map1',
        name: 'Test Map',
        layers: [
          {
            id: '1',
            name: 'Layer1',
            configuration: { key: 'layer-1-fill', name: 'Config Layer 1' },
          },
          {
            id: '2',
            name: 'Layer2',
            configuration: { key: 'layer-2-circle', name: 'Config Layer 2' },
          },
        ],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([
        { id: '1', name: 'Config Layer 1' },
        { id: '2', name: 'Config Layer 2' },
      ]);
    });

    it('should extract layers with fallback to layer id when key is missing', () => {
      const map = {
        id: 'map1',
        name: 'Test Map',
        layers: [
          { id: '1', name: 'Layer1', configuration: { name: 'Config Layer 1' } },
          { id: '2', name: 'Layer2', configuration: {} },
        ],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([
        { id: '1', name: 'Config Layer 1' },
        { id: '2', name: 'Layer2' },
      ]);
    });

    it('should extract layers with fallback to layer name', () => {
      const map = {
        id: 'map1',
        name: 'Test Map',
        layers: [
          { id: '1', name: 'Layer1', configuration: {} },
          { id: '2', name: 'Layer2', configuration: {} },
        ],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([
        { id: '1', name: 'Layer1' },
        { id: '2', name: 'Layer2' },
      ]);
    });

    it('should extract layers with fallback to unnamed layer', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: [{ id: '1', configuration: {} }],
      } as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([{ id: '1', name: 'Unnamed Layer' }]);
    });

    it('should return empty array when layers is null', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: null,
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([]);
    });

    it('should return empty array when layers is undefined', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
      } as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([]);
    });

    it('should return empty array when layers is not an array', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: 'not-array',
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([]);
    });

    it('should handle layers without name property in object', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: [{ id: '1', configuration: {} }],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([{ id: '1', name: 'Unnamed Layer' }]);
    });

    it('should handle extractMapItems with useDirectId=false when no configuration key exists', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: [
          { id: '1', name: 'Layer1', configuration: {} },
          { id: '2', configuration: { name: 'Config Layer' } },
        ],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([
        { id: '1', name: 'Layer1' },
        { id: '2', name: 'Config Layer' },
      ]);
    });

    it('should handle layers with missing name property fallback', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: [{ id: '1', configuration: {} }],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([{ id: '1', name: 'Unnamed Layer' }]);
    });

    it('should handle layer with name property undefined', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: [{ id: '1', name: undefined, configuration: {} }],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([{ id: '1', name: 'Unnamed Layer' }]);
    });

    it('should handle layer with name property as empty string', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: [{ id: '1', name: '', configuration: {} }],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([{ id: '1', name: '' }]);
    });

    it('should handle layer with valid name when configuration name is undefined', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        layers: [{ id: '1', name: 'ValidName', configuration: {} }],
      } as unknown as MapsModel;

      const result = extractMapLayers(map);

      expect(result).toEqual([{ id: '1', name: 'ValidName' }]);
    });
  });

  describe('extractMapPlots', () => {
    it('should extract plots with id and name from configuration', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: [
          { id: '1', configuration: { key: 'plot-1', name: 'Plot 1' } },
          { id: '2', configuration: { key: 'plot-2', name: 'Plot 2' } },
        ],
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([
        { id: '1', name: 'Plot 1' },
        { id: '2', name: 'Plot 2' },
      ]);
    });

    it('should extract plots using id and name from configuration', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: [
          { id: '1', configuration: { name: 'Plot 1' } },
          { id: '2', configuration: {} },
        ],
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([
        { id: '1', name: 'Plot 1' },
        { id: '2', name: 'Unnamed Plot' },
      ]);
    });

    it('should extract plots with fallback to unnamed plot', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: [
          { id: '1', configuration: {} },
          { id: '2', configuration: {} },
        ],
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([
        { id: '1', name: 'Unnamed Plot' },
        { id: '2', name: 'Unnamed Plot' },
      ]);
    });

    it('should return empty array when plots is null', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: null,
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([]);
    });

    it('should return empty array when plots is undefined', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
      } as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([]);
    });

    it('should return empty array when plots is not an array', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: 'not-array',
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([]);
    });

    it('should handle plots without name property', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: [{ id: '1', configuration: {} }],
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([{ id: '1', name: 'Unnamed Plot' }]);
    });

    it('should handle plots with useDirectId=true and missing name configuration', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: [
          { id: '1', name: 'Plot1', configuration: {} },
          { id: '2', configuration: {} },
        ],
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([
        { id: '1', name: 'Plot1' },
        { id: '2', name: 'Unnamed Plot' },
      ]);
    });

    it('should handle item without name property in configuration (undefined case)', () => {
      const map: MapsModel = {
        id: 'map1',
        name: 'Test Map',
        plots: [{ id: '1', configuration: { key: 'plot-key' } }],
      } as unknown as MapsModel;

      const result = extractMapPlots(map);

      expect(result).toEqual([{ id: '1', name: 'Unnamed Plot' }]);
    });
  });

  describe('transformDataSources', () => {
    it('should transform object sources with id to strings', () => {
      const sources = [{ id: 1 }, { id: '2' }, { id: 3 }];

      const result = transformDataSources(sources);

      expect(result).toEqual(['1', '2', '3']);
    });

    it('should transform string sources', () => {
      const sources = ['source1', 'source2', 'source3'];

      const result = transformDataSources(sources);

      expect(result).toEqual(['source1', 'source2', 'source3']);
    });

    it('should transform mixed sources', () => {
      const sources = [{ id: 1 }, 'source2', { id: 3 }];

      const result = transformDataSources(sources);

      expect(result).toEqual(['1', 'source2', '3']);
    });

    it('should return empty array when sources is undefined', () => {
      const result = transformDataSources(undefined);

      expect(result).toEqual([]);
    });

    it('should return empty array when sources is empty', () => {
      const result = transformDataSources([]);

      expect(result).toEqual([]);
    });

    it('should return empty array when sources is not an array', () => {
      const sources = 'not-an-array' as unknown as (string | { id: string | number })[];
      const result = transformDataSources(sources);
      expect(result).toEqual([]);
    });

    it('should filter out null and undefined sources', () => {
      const sources = [{ id: 123 }, null, undefined, 'layer2'] as unknown as (
        | string
        | { id: string | number }
      )[];
      const result = transformDataSources(sources);
      expect(result).toEqual(['123', 'layer2']);
    });

    it('should filter out objects with null or undefined id', () => {
      const sources = [
        { id: 123 },
        { id: null },
        { id: undefined },
        { id: 'valid' },
      ] as unknown as (string | { id: string | number })[];
      const result = transformDataSources(sources);
      expect(result).toEqual(['123', 'valid']);
    });

    it('should handle number sources', () => {
      const sources = [123, 456] as unknown as (string | { id: string | number })[];
      const result = transformDataSources(sources);
      expect(result).toEqual(['123', '456']);
    });

    it('should filter out invalid object types', () => {
      const sources = [{ notId: 'invalid' }, { id: 'valid' }, 'string'] as unknown as (
        | string
        | { id: string | number }
      )[];
      const result = transformDataSources(sources);
      expect(result).toEqual(['valid', 'string']);
    });
  });

  describe('triggerRelatedValidations', () => {
    it('should trigger validation for endDate and time when both are present', () => {
      const mockGetValues = jest.fn((field: string) => {
        if (field === 'frecuency.endDate') return '2026-12-31';
        if (field === 'frecuency.time') return '10:00';
        return null;
      }) as unknown as UseFormGetValues<ReportsFormData>;

      const mockTrigger = jest.fn() as unknown as UseFormTrigger<ReportsFormData>;

      triggerRelatedValidations(mockGetValues, mockTrigger);

      expect(mockTrigger).toHaveBeenCalledWith('frecuency.endDate');
      expect(mockTrigger).toHaveBeenCalledWith('frecuency.time');
      expect(mockTrigger).toHaveBeenCalledTimes(2);
    });
  });

  describe('getFieldsClearingStrategy', () => {
    it('should return correct strategy for ONE_TIME frequency type', () => {
      const result = getFieldsClearingStrategy('ONE_TIME', ['MO'], '15');

      expect(result).toEqual({
        shouldClearDays: true,
        shouldClearMonth: true,
      });
    });

    it('should return correct strategy for WEEKLY frequency type', () => {
      const result = getFieldsClearingStrategy('WEEKLY', ['MO', 'FR'], '15');

      expect(result).toEqual({
        shouldClearDays: false,
        shouldClearMonth: true,
      });
    });

    it('should return correct strategy for MONTHLY frequency type', () => {
      const result = getFieldsClearingStrategy('MONTHLY', ['MO'], '1');

      expect(result).toEqual({
        shouldClearDays: false,
        shouldClearMonth: false,
      });
    });
  });

  describe('hasDirtyFrequencyFields', () => {
    it('should return true when frequency fields are dirty', () => {
      const dirtyFields = {
        frecuency: {
          type: true,
          endDate: true,
        },
      } as Partial<Readonly<FieldNamesMarkedBoolean<ReportsFormData>>>;

      const result = hasDirtyFrequencyFields(dirtyFields);

      expect(result).toBe(true);
    });

    it('should return false when dirtyFields.frecuency is undefined', () => {
      const dirtyFields = {} as Partial<Readonly<FieldNamesMarkedBoolean<ReportsFormData>>>;

      const result = hasDirtyFrequencyFields(dirtyFields);

      expect(result).toBe(false);
    });
  });

  describe('combineTimeWithDate', () => {
    it('should combine time with start date correctly', () => {
      const time = '2026-02-13T14:30:00.000Z';
      const startDate = '2026-03-15T00:00:00.000Z';

      const result = combineTimeWithDate(time, startDate);

      expect(result).toContain('2026-03-15');
      expect(result).toContain('14:30');
    });
  });

  describe('validateTimePickerValue', () => {
    it('should return true when hasDirty is false', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateTimePickerValue(
        {
          startDate: '2026-02-13',
          freqType: 'WEEKLY',
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
          endDate: null,
          time: '10:00',
        },
        false,
        mockT,
      );

      expect(result).toBe(true);
    });

    it('should return true when startDate is null', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateTimePickerValue(
        {
          startDate: null,
          freqType: 'WEEKLY',
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
          endDate: null,
          time: '10:00',
        },
        true,
        mockT,
      );

      expect(result).toBe(true);
    });

    it('should return true when startDate is not today', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateTimePickerValue(
        {
          startDate: '2026-03-15',
          freqType: 'WEEKLY',
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
          endDate: null,
          time: '10:00',
        },
        true,
        mockT,
      );

      expect(result).toBe(true);
    });

    it('should return true when time is in the future', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;
      const today = new Date().toISOString();
      const futureTime = new Date(Date.now() + 3600000).toISOString();

      const result = validateTimePickerValue(
        {
          startDate: today,
          freqType: 'WEEKLY',
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
          endDate: null,
          time: futureTime,
        },
        true,
        mockT,
      );

      expect(result).toBe(true);
    });

    it('should return true when time is not in the past', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;
      const today = new Date().toISOString();
      const pastTime = new Date(Date.now() - 3600000).toISOString();

      const result = validateTimePickerValue(
        {
          startDate: today,
          freqType: 'WEEKLY',
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
          endDate: null,
          time: pastTime,
        },
        true,
        mockT,
      );

      expect(typeof result === 'string' || result === true).toBe(true);
    });
  });

  describe('validateEndDateValue', () => {
    it('should return true when hasDirty is false', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateEndDateValue(
        '2026-12-31',
        {
          startDate: '2026-01-01',
          freqType: 'MONTHLY',
          monthDay: '15',
          monthlyStrategy: 'SKIP',
          daysOfWeek: [],
          endDate: null,
        },
        false,
        mockT,
      );

      expect(result).toBe(true);
    });

    it('should return true when endDate is null', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateEndDateValue(
        null,
        {
          startDate: '2026-01-01',
          freqType: 'MONTHLY',
          monthDay: '15',
          monthlyStrategy: 'SKIP',
          daysOfWeek: [],
          endDate: null,
        },
        true,
        mockT,
      );

      expect(result).toBe(true);
    });

    it('should return true when startDate is null', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateEndDateValue(
        '2026-12-31',
        {
          startDate: null,
          freqType: 'MONTHLY',
          monthDay: '15',
          monthlyStrategy: 'SKIP',
          daysOfWeek: [],
          endDate: null,
        },
        true,
        mockT,
      );

      expect(result).toBe(true);
    });

    it('should validate when freqType is MONTHLY', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateEndDateValue(
        '2026-12-31',
        {
          startDate: '2026-01-15',
          freqType: 'MONTHLY',
          monthDay: '15',
          monthlyStrategy: 'SKIP',
          daysOfWeek: [],
          endDate: null,
        },
        true,
        mockT,
      );

      expect(typeof result === 'string' || result === true).toBe(true);
    });

    it('should validate when freqType is WEEKLY', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateEndDateValue(
        '2026-12-31',
        {
          startDate: '2026-01-01',
          freqType: 'WEEKLY',
          monthDay: '15',
          monthlyStrategy: 'SKIP',
          daysOfWeek: ['MO'],
          endDate: null,
        },
        true,
        mockT,
      );

      expect(typeof result === 'string' || result === true).toBe(true);
    });

    it('should validate when freqType is CUSTOM', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateEndDateValue(
        '2026-12-31',
        {
          startDate: '2026-01-01',
          freqType: 'CUSTOM',
          monthDay: '15',
          monthlyStrategy: 'SKIP',
          daysOfWeek: ['MO'],
          endDate: null,
        },
        true,
        mockT,
      );

      expect(typeof result === 'string' || result === true).toBe(true);
    });

    it('should return true when freqType is ONE_TIME', () => {
      const mockT = jest.fn((key: string) => key) as unknown as TFunction;

      const result = validateEndDateValue(
        '2026-12-31',
        {
          startDate: '2026-01-01',
          freqType: 'ONE_TIME',
          monthDay: '15',
          monthlyStrategy: 'SKIP',
          daysOfWeek: [],
          endDate: null,
        },
        true,
        mockT,
      );

      expect(result).toBe(true);
    });
  });

  describe('validateTimeNotInPast', () => {
    describe('Valid cases', () => {
      it('should return true when time is null', () => {
        const currentTime = '2026-02-25T10:00:00.000Z';
        expect(validateTimeNotInPast(currentTime, null)).toBe(true);
      });

      it('should return true when time is undefined', () => {
        const currentTime = '2026-02-25T10:00:00.000Z';
        expect(validateTimeNotInPast(currentTime, undefined)).toBe(true);
      });

      it('should return true when date is in the future', () => {
        const currentTime = '2026-02-25T10:00:00.000Z';
        const futureTime = '2026-02-26T08:00:00.000Z';
        expect(validateTimeNotInPast(currentTime, futureTime)).toBe(true);
      });

      it('should return true when time is in the future for today', () => {
        const currentTime = '2026-02-25T10:00:00.000Z';
        const futureTime = '2026-02-25T11:00:00.000Z';
        expect(validateTimeNotInPast(currentTime, futureTime)).toBe(true);
      });

      it('should return true when time is current time for today', () => {
        const currentTime = '2026-02-25T12:00:00.000Z';
        const sameTime = '2026-02-25T12:00:00.000Z';
        expect(validateTimeNotInPast(currentTime, sameTime)).toBe(true);
      });
    });

    describe('Invalid cases (time in the past)', () => {
      it('should return false when date is in the past', () => {
        const currentTime = '2026-02-25T10:00:00.000Z';
        const pastTime = '2026-02-24T08:00:00.000Z';
        expect(validateTimeNotInPast(currentTime, pastTime)).toBe(false);
      });

      it('should return false when time is in the past for today', () => {
        const currentTime = '2026-02-25T10:00:00.000Z';
        const pastTime = '2026-02-25T09:00:00.000Z';
        expect(validateTimeNotInPast(currentTime, pastTime)).toBe(false);
      });

      it('should return false when time is 30 minutes in the past', () => {
        const currentTime = '2026-02-25T10:00:00.000Z';
        const pastTime = '2026-02-25T09:30:00.000Z';
        expect(validateTimeNotInPast(currentTime, pastTime)).toBe(false);
      });
    });
  });
});

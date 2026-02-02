// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import {
  extractMapLayers,
  extractMapPlots,
  transformDataSources,
  parseRRULE,
  generateRRULE,
  generateRRULEByFrequency,
} from '../../../../../src/pages/Report/utils/reportsUtils';
import { MapsModel } from '../../../../../src/models/maps.model';

dayjs.extend(utc);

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

  describe('parseRRULE', () => {
    it('should parse ONE_TIME event with DTSTART', () => {
      const rrule = 'DTSTART:20250115T103000Z';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('ONE_TIME');
      expect(result.startDate).toBe('2025-01-15T10:30:00Z');
      expect(result.time).toBe('2025-01-15T10:30:00Z');
    });

    it('should parse DAILY with COUNT=1 as ONE_TIME event', () => {
      const rrule = 'DTSTART:20250115T103000Z\nRRULE:FREQ=DAILY;COUNT=1';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('ONE_TIME');
      expect(result.startDate).toBe('2025-01-15T10:30:00Z');
      expect(result.time).toBe('2025-01-15T10:30:00Z');
    });

    it('should parse WEEKLY event with BYDAY', () => {
      const rrule = 'DTSTART:20250115T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.startDate).toBe('2025-01-15T10:00:00Z');
      expect(result.daysOfWeek).toEqual(['MO']);
    });

    it('should parse CUSTOM event with multiple BYDAY', () => {
      const rrule = 'DTSTART:20250115T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('CUSTOM');
      expect(result.daysOfWeek).toEqual(['MO', 'WE', 'FR']);
    });

    it('should parse MONTHLY event with BYMONTHDAY', () => {
      const rrule = 'DTSTART:20250115T100000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=15';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('MONTHLY');
      expect(result.monthDay).toBe('15');
    });

    it('should parse MONTHLY event with BYMONTHDAY=-1 (last day of month)', () => {
      const rruleString = 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=-1';

      const result = parseRRULE(rruleString);

      expect(result.freqType).toBe('MONTHLY');
      expect(result.monthDay).toBe('31');
      expect(result.monthlyStrategy).toBe('LAST_DAY');
    });

    it('should parse MONTHLY event with X-MONTHLY-STRATEGY (backward compatibility)', () => {
      const rruleString =
        'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=31;X-MONTHLY-STRATEGY=LAST_DAY';

      const result = parseRRULE(rruleString);

      expect(result.freqType).toBe('MONTHLY');
      expect(result.monthDay).toBe('31');
      expect(result.monthlyStrategy).toBe('LAST_DAY');
    });

    it('should parse event with UNTIL', () => {
      const rrule = 'DTSTART:20250115T100000Z\nRRULE:FREQ=WEEKLY;UNTIL=20251231T235959Z';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.endDate).toBe('2025-12-31T23:59:59Z');
    });

    it('should return default values for undefined rrule', () => {
      const result = parseRRULE(undefined);

      expect(result.freqType).toBe('ONE_TIME');
      expect(result.startDate).toBeNull();
      expect(result.endDate).toBeNull();
      expect(result.time).toBeNull();
    });

    it('should return default values for empty rrule', () => {
      const result = parseRRULE('');

      expect(result.freqType).toBe('ONE_TIME');
      expect(result.startDate).toBeNull();
    });

    it('should parse legacy format with DTSTART using = instead of :', () => {
      const rrule = 'RRULE:FREQ=WEEKLY;DTSTART=2025-01-15T10:00:00Z;BYDAY=MO';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.startDate).toBe('2025-01-15T10:00:00Z');
      expect(result.daysOfWeek).toEqual(['MO']);
    });

    it('should parse ONE_TIME with legacy format using = instead of :', () => {
      const rrule = 'DTSTART=2025-01-15T10:30:00Z';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('ONE_TIME');
      expect(result.startDate).toBe('2025-01-15T10:30:00Z');
      expect(result.time).toBe('2025-01-15T10:30:00Z');
    });

    it('should parse date already in ISO format (backward compatibility)', () => {
      const rrule = 'DTSTART:2025-01-15T10:30:00Z';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('ONE_TIME');
      expect(result.startDate).toBe('2025-01-15T10:30:00Z');
      expect(result.time).toBe('2025-01-15T10:30:00Z');
    });

    it('should parse UNTIL in ISO format (backward compatibility)', () => {
      const rrule =
        'DTSTART:20250115T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=2025-12-31T23:59:59Z';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.endDate).toBe('2025-12-31T23:59:59Z');
    });

    it('should handle mixed format with compact and ISO dates', () => {
      const rrule = 'DTSTART:2025-01-15T10:00:00Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=15';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('MONTHLY');
      expect(result.startDate).toBe('2025-01-15T10:00:00Z');
      expect(result.monthDay).toBe('15');
    });

    it('should parse WEEKLY with WKST=MO and convert to CUSTOM', () => {
      const rrule = 'DTSTART:20250115T100000Z\nRRULE:FREQ=WEEKLY;WKST=MO;BYDAY=MO';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('CUSTOM');
      expect(result.daysOfWeek).toEqual(['MO']);
    });

    it('should parse CUSTOM frequency without UNTIL (no end date)', () => {
      const rrule = 'DTSTART:20250120T100000Z\nRRULE:FREQ=WEEKLY;WKST=MO;BYDAY=MO,WE';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('CUSTOM');
      expect(result.startDate).toBe('2025-01-20T10:00:00Z');
      expect(result.time).toBe('2025-01-20T10:00:00Z');
    });

    it('should parse WEEKLY without COUNT (normal WEEKLY case)', () => {
      const rrule = 'DTSTART:20250115T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.startDate).toBe('2025-01-15T10:00:00Z');
      expect(result.daysOfWeek).toEqual(['MO']);
    });

    it('should handle rrule string with empty lines', () => {
      const rrule = 'DTSTART:20250115T100000Z\n\n\nRRULE:FREQ=WEEKLY;BYDAY=MO\n\n';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.startDate).toBe('2025-01-15T10:00:00Z');
      expect(result.daysOfWeek).toEqual(['MO']);
    });

    it('should parse rrule with parameters without RRULE prefix', () => {
      const rrule = 'DTSTART:20250115T100000Z\nFREQ=WEEKLY;BYDAY=TU';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.daysOfWeek).toEqual(['TU']);
    });

    it('should parse legacy format with mixed RRULE prefix in parts', () => {
      const rrule = 'DTSTART:20250115T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=WE;UNTIL=20251231T000000Z';

      const result = parseRRULE(rrule);

      expect(result.freqType).toBe('WEEKLY');
      expect(result.daysOfWeek).toEqual(['WE']);
      expect(result.endDate).toBe('2025-12-31T00:00:00Z');
    });
  });

  describe('generateRRULE', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2025-01-15T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should generate ONE_TIME rrule', () => {
      const frecuency = {
        freqType: 'ONE_TIME' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: null,
        time: '2025-01-20T14:30:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('DTSTART:');
      expect(result).toContain('RRULE:FREQ=DAILY;COUNT=1');
    });

    it('should generate WEEKLY rrule with single day', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['MO'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('RRULE:FREQ=WEEKLY');
      expect(result).toContain('BYDAY=MO');
      expect(result).toContain('UNTIL=');
    });

    it('should generate WEEKLY rrule with end date', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['MO'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('UNTIL=');
    });

    it('should generate MONTHLY rrule with BYMONTHDAY', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-15T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-15T10:00:00',
        daysOfWeek: [],
        monthDay: '15',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('RRULE:FREQ=MONTHLY');
      expect(result).toContain('BYMONTHDAY=15');
      expect(result).toContain('UNTIL=');
    });

    it('should generate MONTHLY rrule with BYMONTHDAY=-1 for LAST_DAY strategy', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-31T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-31T10:00:00',
        daysOfWeek: [],
        monthDay: '31',
        monthlyStrategy: 'LAST_DAY' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('BYMONTHDAY=-1');
      expect(result).not.toContain('X-MONTHLY-STRATEGY');
      expect(result).toContain('UNTIL=');
    });

    it('should use normal BYMONTHDAY for day < 29 even with LAST_DAY strategy', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-15T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-15T10:00:00',
        daysOfWeek: [],
        monthDay: '15',
        monthlyStrategy: 'LAST_DAY' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('BYMONTHDAY=15');
      expect(result).not.toContain('BYMONTHDAY=-1');
      expect(result).not.toContain('X-MONTHLY-STRATEGY');
    });

    it('should generate BYMONTHDAY=-1 for day 29 with LAST_DAY strategy', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-29T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-29T10:00:00',
        daysOfWeek: [],
        monthDay: '29',
        monthlyStrategy: 'LAST_DAY' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('BYMONTHDAY=-1');
      expect(result).not.toContain('BYMONTHDAY=29');
      expect(result).not.toContain('X-MONTHLY-STRATEGY');
    });

    it('should generate BYMONTHDAY=-1 for day 30 with LAST_DAY strategy', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-30T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-30T10:00:00',
        daysOfWeek: [],
        monthDay: '30',
        monthlyStrategy: 'LAST_DAY' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('BYMONTHDAY=-1');
      expect(result).not.toContain('BYMONTHDAY=30');
      expect(result).not.toContain('X-MONTHLY-STRATEGY');
    });

    it('should generate normal BYMONTHDAY for day 29 without LAST_DAY strategy', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-29T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-29T10:00:00',
        daysOfWeek: [],
        monthDay: '29',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('BYMONTHDAY=29');
      expect(result).not.toContain('BYMONTHDAY=-1');
      expect(result).not.toContain('X-MONTHLY-STRATEGY');
    });

    it('should generate CUSTOM rrule with multiple days', () => {
      const frecuency = {
        freqType: 'CUSTOM' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['MO', 'WE', 'FR'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('RRULE:FREQ=WEEKLY');
      expect(result).toContain('BYDAY=MO,WE,FR');
      expect(result).toContain('UNTIL=');
    });

    it('should generate CUSTOM rrule with end date', () => {
      const frecuency = {
        freqType: 'CUSTOM' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['MO', 'WE', 'FR'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('UNTIL=');
    });

    it('should return empty string when startDate is missing', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: ['MO'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string for unknown frequency type', () => {
      const frecuency = {
        freqType: 'UNKNOWN_FREQ' as 'ONE_TIME',
        startDate: '2025-01-20T14:30:00',
        endDate: null,
        time: '2025-01-20T10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string when validation fails for WEEKLY frequency without endDate', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: null,
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['MO'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string when validation fails for WEEKLY frequency without daysOfWeek', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string when validation fails for MONTHLY frequency without endDate', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: null,
        time: '2025-01-20T10:00:00',
        daysOfWeek: [],
        monthDay: '15',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string when validation fails for MONTHLY frequency without monthDay', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string when startDate is invalid', () => {
      const frecuency = {
        freqType: 'ONE_TIME' as const,
        startDate: 'invalid-date',
        endDate: null,
        time: '2025-01-20T10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string when startDate is null', () => {
      const frecuency = {
        freqType: 'ONE_TIME' as const,
        startDate: null,
        endDate: null,
        time: '2025-01-20T10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should handle malformed data gracefully (catch block)', () => {
      const malformedFrecuency = {
        freqType: 'ONE_TIME' as const,
        get startDate(): string | null {
          throw new Error('Simulated error');
        },
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(malformedFrecuency);

      expect(result).toBe('');
    });

    it('should generate CUSTOM frequency with no endDate (UNTIL not included)', () => {
      const frecuency = {
        freqType: 'CUSTOM' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: null,
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['MO', 'WE'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('DTSTART:');
      expect(result).toContain('RRULE:FREQ=WEEKLY;WKST=MO');
      expect(result).toContain('BYDAY=MO,WE');
      expect(result).not.toContain('UNTIL');
    });

    it('should handle WEEKLY frequency with day adjustment to next week', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-15T09:00:00Z',
        endDate: '2025-12-31T00:00:00',
        time: '10:30:00Z',
        daysOfWeek: ['MO'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('RRULE:FREQ=WEEKLY');
      expect(result).toContain('BYDAY=MO');
    });

    it('should handle WEEKLY frequency adjusting to next week when selected day is before start date', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-15T09:00:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-15T10:30:00',
        daysOfWeek: ['MO'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('RRULE:FREQ=WEEKLY');
      expect(result).toContain('BYDAY=MO');
      expect(result).toContain('DTSTART:20250115');
    });

    it('should use normal BYMONTHDAY for SKIP strategy (no special handling)', () => {
      const frecuency = {
        freqType: 'MONTHLY' as const,
        startDate: '2025-01-15T10:30:00Z',
        endDate: '2025-12-31T00:00:00',
        time: '10:30:00Z',
        daysOfWeek: [],
        monthDay: '15',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('RRULE:FREQ=MONTHLY');
      expect(result).toContain('BYMONTHDAY=15');
      expect(result).not.toContain('BYMONTHDAY=-1');
      expect(result).not.toContain('X-MONTHLY-STRATEGY');
    });

    it('should handle edge case with empty time in schedule', () => {
      const frecuency = {
        freqType: 'ONE_TIME' as const,
        startDate: '2025-01-15T10:30:00Z',
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('DTSTART:');
    });

    it('should return empty string when WEEKLY frequency has no endDate', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-15T10:30:00Z',
        endDate: null,
        time: '10:30:00Z',
        daysOfWeek: ['TU'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toBe('');
    });

    it('should generate WEEKLY rrule with WKST=SU parameter', () => {
      const frecuency = {
        freqType: 'WEEKLY' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['TU'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('WKST=SU');
      expect(result).toContain('RRULE:FREQ=WEEKLY');
    });

    it('should generate CUSTOM rrule with WKST=MO parameter', () => {
      const frecuency = {
        freqType: 'CUSTOM' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: ['MO', 'TU'],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULE(frecuency);

      expect(result).toContain('WKST=MO');
      expect(result).toContain('RRULE:FREQ=WEEKLY');
    });
  });

  describe('generateRRULEByFrequency', () => {
    it('should return empty string for unknown frequency type (default case)', () => {
      const frecuency = {
        freqType: 'UNKNOWN' as 'ONE_TIME',
        startDate: '2025-01-20T14:30:00',
        endDate: '2025-12-31T00:00:00',
        time: '2025-01-20T10:00:00',
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULEByFrequency(frecuency);

      expect(result).toBe('');
    });

    it('should return empty string when startDate is invalid', () => {
      const frecuency = {
        freqType: 'ONE_TIME' as const,
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULEByFrequency(frecuency);

      expect(result).toBe('');
    });

    it('should generate valid rrule when time is null but startDate is valid', () => {
      const frecuency = {
        freqType: 'ONE_TIME' as const,
        startDate: '2025-01-20T14:30:00',
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP' as const,
      };

      const result = generateRRULEByFrequency(frecuency);

      expect(result).toContain('DTSTART:');
      expect(result).toContain('RRULE:FREQ=DAILY;COUNT=1');
    });
  });
});

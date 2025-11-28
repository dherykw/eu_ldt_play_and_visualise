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
} from '../../../src/utils/reportsUtils';
import { MapsModel } from '../../../src/models/maps.model';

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
        { id: 'layer-1-fill', name: 'Config Layer 1' },
        { id: 'layer-2-circle', name: 'Config Layer 2' },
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
  });

  describe('parseRRULE', () => {
    it('should parse ONE_TIME event with DTSTART', () => {
      const rrule = 'DTSTART=2025-01-15T10:30:00Z';

      const result = parseRRULE(rrule);

      expect(result.freq).toBe('ONE_TIME');
      expect(result.schedule.startDate).toBe('2025-01-15T10:30:00Z');
      expect(result.schedule.time).toBe('2025-01-15T10:30:00Z');
    });

    it('should parse WEEKLY event with BYDAY', () => {
      const rrule = 'RRULE:FREQ=WEEKLY;DTSTART=2025-01-15T10:00:00Z;BYDAY=MO';

      const result = parseRRULE(rrule);

      expect(result.freq).toBe('WEEKLY');
      expect(result.schedule.startDate).toBe('2025-01-15T10:00:00Z');
      expect(result.schedule.daysOfWeek).toEqual(['MO']);
    });

    it('should parse CUSTOM event with multiple BYDAY', () => {
      const rrule = 'RRULE:FREQ=WEEKLY;DTSTART=2025-01-15T10:00:00Z;BYDAY=MO,WE,FR';

      const result = parseRRULE(rrule);

      expect(result.freq).toBe('CUSTOM');
      expect(result.schedule.daysOfWeek).toEqual(['MO', 'WE', 'FR']);
    });

    it('should parse MONTHLY event with BYMONTHDAY', () => {
      const rrule = 'RRULE:FREQ=MONTHLY;DTSTART=2025-01-15T10:00:00Z;BYMONTHDAY=15';

      const result = parseRRULE(rrule);

      expect(result.freq).toBe('MONTHLY');
      expect(result.schedule.monthDay).toBe(15);
    });

    it('should parse MONTHLY event with X-MONTHLY-STRATEGY', () => {
      const rruleString = [
        'RRULE:FREQ=MONTHLY',
        'DTSTART=2025-01-31T10:00:00Z',
        'BYMONTHDAY=31',
        'X-MONTHLY-STRATEGY=LAST_DAY',
      ].join(';');

      const result = parseRRULE(rruleString);

      expect(result.freq).toBe('MONTHLY');
      expect(result.schedule.monthDay).toBe(31);
      expect(result.schedule.monthlyStrategy).toBe('LAST_DAY');
    });

    it('should parse event with UNTIL', () => {
      const rrule = 'RRULE:FREQ=WEEKLY;DTSTART=2025-01-15T10:00:00Z;UNTIL=2025-12-31T23:59:59Z';

      const result = parseRRULE(rrule);

      expect(result.freq).toBe('WEEKLY');
      expect(result.schedule.endDate).toBe('2025-12-31T23:59:59Z');
    });

    it('should return default values for undefined rrule', () => {
      const result = parseRRULE(undefined);

      expect(result.freq).toBe('ONE_TIME');
      expect(result.schedule.startDate).toBeNull();
      expect(result.schedule.endDate).toBeNull();
      expect(result.schedule.time).toBeNull();
    });

    it('should return default values for empty rrule', () => {
      const result = parseRRULE('');

      expect(result.freq).toBe('ONE_TIME');
      expect(result.schedule.startDate).toBeNull();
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
      const data = {
        frecuency: 'ONE_TIME',
        schedule: {
          startDate: '2025-01-20T14:30:00',
          endDate: null,
          time: '2025-01-20T14:30:00',
          daysOfWeek: [],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toContain('DTSTART=');
      expect(result).not.toContain('RRULE:');
    });

    it('should generate WEEKLY rrule with single day', () => {
      const data = {
        frecuency: 'WEEKLY',
        schedule: {
          startDate: '2025-01-20T14:30:00',
          endDate: null,
          time: '2025-01-20T10:00:00',
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toContain('RRULE:FREQ=WEEKLY');
      expect(result).toContain('BYDAY=MO');
    });

    it('should generate WEEKLY rrule with end date', () => {
      const data = {
        frecuency: 'WEEKLY',
        schedule: {
          startDate: '2025-01-20T14:30:00',
          endDate: '2025-12-31T00:00:00',
          time: '2025-01-20T10:00:00',
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toContain('UNTIL=');
    });

    it('should generate MONTHLY rrule with BYMONTHDAY', () => {
      const data = {
        frecuency: 'MONTHLY',
        schedule: {
          startDate: '2025-01-15T14:30:00',
          endDate: null,
          time: '2025-01-15T10:00:00',
          daysOfWeek: [],
          monthDay: '15',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toContain('RRULE:FREQ=MONTHLY');
      expect(result).toContain('BYMONTHDAY=15');
    });

    it('should generate MONTHLY rrule with X-MONTHLY-STRATEGY for day >= 29', () => {
      const data = {
        frecuency: 'MONTHLY',
        schedule: {
          startDate: '2025-01-31T14:30:00',
          endDate: null,
          time: '2025-01-31T10:00:00',
          daysOfWeek: [],
          monthDay: '31',
          monthlyStrategy: 'LAST_DAY',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toContain('BYMONTHDAY=31');
      expect(result).toContain('X-MONTHLY-STRATEGY=LAST_DAY');
    });

    it('should not add X-MONTHLY-STRATEGY for day < 29', () => {
      const data = {
        frecuency: 'MONTHLY',
        schedule: {
          startDate: '2025-01-15T14:30:00',
          endDate: null,
          time: '2025-01-15T10:00:00',
          daysOfWeek: [],
          monthDay: '15',
          monthlyStrategy: 'LAST_DAY',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).not.toContain('X-MONTHLY-STRATEGY');
    });

    it('should generate CUSTOM rrule with multiple days', () => {
      const data = {
        frecuency: 'CUSTOM',
        schedule: {
          startDate: '2025-01-20T14:30:00',
          endDate: null,
          time: '2025-01-20T10:00:00',
          daysOfWeek: ['MO', 'WE', 'FR'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toContain('RRULE:FREQ=WEEKLY');
      expect(result).toContain('BYDAY=MO,WE,FR');
    });

    it('should generate CUSTOM rrule with end date', () => {
      const data = {
        frecuency: 'CUSTOM',
        schedule: {
          startDate: '2025-01-20T14:30:00',
          endDate: '2025-12-31T00:00:00',
          time: '2025-01-20T10:00:00',
          daysOfWeek: ['MO', 'WE', 'FR'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toContain('UNTIL=');
    });

    it('should return empty string when startDate is missing', () => {
      const data = {
        frecuency: 'WEEKLY',
        schedule: {
          startDate: null,
          endDate: null,
          time: null,
          daysOfWeek: ['MO'],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toBe('');
    });

    it('should return empty string for unknown frequency type', () => {
      const data = {
        frecuency: 'UNKNOWN_FREQ',
        schedule: {
          startDate: '2025-01-20T14:30:00',
          endDate: null,
          time: '2025-01-20T10:00:00',
          daysOfWeek: [],
          monthDay: '',
          monthlyStrategy: 'SKIP',
        },
      } as unknown as Parameters<typeof generateRRULE>[0];

      const result = generateRRULE(data);

      expect(result).toBe('');
    });
  });
});

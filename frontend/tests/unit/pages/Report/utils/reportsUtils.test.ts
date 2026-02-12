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
} from '../../../../../src/pages/Report/utils/reportsUtils';
import { MapsModel } from '../../../../../src/models/maps.model';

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
});

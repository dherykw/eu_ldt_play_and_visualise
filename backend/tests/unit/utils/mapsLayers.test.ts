// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { CirclePaint } from 'mapbox-gl';
import {
  sortLayers,
  mapFillLayerProps,
  mapLineLayerProps,
  mapSymbolLayerProps,
  mapCircleLayerProps,
  mapRasterLayerProps,
  mapLayerConfigToLayerProps,
} from '../../../src/utils/mapsLayers';
import { MapLayersPlots } from '../../../src/types/map.types';

describe('sortLayers', () => {
  it('should correctly sort a simple dependency chain', () => {
    const layers: MapLayersPlots[] = [
      { id: 'B', configuration: { key: 'B', beforeKey: 'A' } } as any,
      { id: 'A', configuration: { key: 'A', beforeKey: null } } as any,
    ];
    const sorted = sortLayers(layers);
    expect(sorted.map((l) => l.configuration.key)).toEqual(['A', 'B']);
  });

  it('should correctly sort a more complex dependency chain', () => {
    const layers: MapLayersPlots[] = [
      { id: 'C', configuration: { key: 'C', beforeKey: 'B' } } as any,
      { id: 'A', configuration: { key: 'A', beforeKey: null } } as any,
      { id: 'B', configuration: { key: 'B', beforeKey: 'A' } } as any,
    ];
    const sorted = sortLayers(layers);
    expect(sorted.map((l) => l.configuration.key)).toEqual(['A', 'B', 'C']);
  });

  it('should handle multiple layers without dependencies', () => {
    const layers: MapLayersPlots[] = [
      { id: 'C', configuration: { key: 'C', beforeKey: null } } as any,
      { id: 'A', configuration: { key: 'A', beforeKey: null } } as any,
      { id: 'B', configuration: { key: 'B', beforeKey: null } } as any,
    ];
    const sorted = sortLayers(layers);
    expect(sorted.length).toBe(3);
    expect(sorted.map((l) => l.configuration.key).sort()).toEqual([
      'A',
      'B',
      'C',
    ]);
  });

  it('should place dependent layers after their dependencies', () => {
    const layers: MapLayersPlots[] = [
      { id: 'D', configuration: { key: 'D', beforeKey: 'B' } } as any,
      { id: 'A', configuration: { key: 'A', beforeKey: null } } as any,
      { id: 'C', configuration: { key: 'C', beforeKey: null } } as any,
      { id: 'B', configuration: { key: 'B', beforeKey: null } } as any,
    ];
    const sorted = sortLayers(layers);
    const keyOrder = sorted.map((l) => l.configuration.key);
    expect(keyOrder.indexOf('B')).toBeLessThan(keyOrder.indexOf('D'));
  });

  it('should return an empty array for empty input', () => {
    expect(sortLayers([])).toEqual([]);
  });

  it('should handle a single populated places layer without beforeKey', () => {
    const layers: MapLayersPlots[] = [
      {
        id: 'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270',
        configuration: {
          key: 'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle',
          name: 'Populated places',
          type: 'circle',
          unit: 'M',
          color:
            '{"type":"CAT","default":"#f5a623ff","propField":"iso_a2","catColors":{"ES":"blue","FR":"red"}}',
          height: '0',
          opacity: '100',
          beforeKey: null,
          color_type: 'CAT',
          visibility: 'true',
          interactive: 'true',
          color_default: '#f5a623ff',
          color_propField: 'iso_a2',
        },
      } as any,
    ];
    const sorted = sortLayers(layers);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].configuration.key).toBe(
      'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle'
    );
  });

  it('should handle filtered layers with filter() method', () => {
    const allLayers: MapLayersPlots[] = [
      {
        id: 'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270',
        configuration: {
          key: 'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle',
          name: 'Populated places',
          type: 'circle',
          beforeKey: null,
        },
      } as any,
      {
        id: 'other-id',
        configuration: {
          key: 'other-key',
          name: 'Other Layer',
          type: 'fill',
          beforeKey: null,
        },
      } as any,
    ];

    const onlyLayers = ['e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle'];
    const filteredLayers = allLayers.filter((layer) =>
      onlyLayers.includes(layer?.configuration?.key)
    );

    const sorted = sortLayers(filteredLayers);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].configuration.key).toBe(
      'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle'
    );
  });

  it('should ignore missing dependencies when filtering layers', () => {
    const layers: MapLayersPlots[] = [
      {
        id: 'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270',
        configuration: {
          key: 'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle',
          name: 'Populated places',
          type: 'circle',
          beforeKey: 'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-symbol',
        },
      } as any,
    ];

    const sorted = sortLayers(layers);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].configuration.key).toBe(
      'e1d6d3ce-5577-4fdb-b46a-1fc4a2204270-circle'
    );
  });
});

describe('Layer Prop Mappers', () => {
  const baseLayerConfig: MapLayersPlots = {
    id: 'source-123',
    configuration: {
      key: 'layer-abc',
      type: 'fill',
      name: 'Test Layer',
      visibility: 'true',
      color: '#ff0000',
      opacity: '50',
      beforeKey: 'another-layer',
    },
  };

  describe('mapFillLayerProps', () => {
    it('should map a complete fill layer configuration', () => {
      const result = mapFillLayerProps(baseLayerConfig);
      expect(result.layer.type).toBe('fill');
      expect(result.layer.id).toBe('layer-abc');
      expect(result.layer.source).toBe('source-123');
      expect(result.beforeId).toBe('another-layer');
      expect(result.layer.layout).toEqual({ visibility: 'visible' });
      expect(result.layer.paint).toEqual({
        'fill-color': ['get', 'pv-color-fill'],
        'fill-opacity': 0.5,
      });
    });

    it('should apply default values for a minimal fill layer', () => {
      const minimalLayer: MapLayersPlots = {
        id: 'source-123',
        configuration: { key: 'layer-abc', type: 'fill', name: 'Test' },
      };
      const result = mapFillLayerProps(minimalLayer);
      expect(result.layer.layout).toEqual({ visibility: 'none' });
      expect(result.layer.paint).toEqual({
        'fill-color': ['get', 'pv-color-fill'],
        'fill-opacity': 1,
      });
    });
  });

  describe('mapLineLayerProps', () => {
    it('should map a complete line layer configuration', () => {
      const lineLayer = {
        ...baseLayerConfig,
        configuration: {
          ...baseLayerConfig.configuration,
          type: 'line',
          width: '3',
          lineCap: 'round',
          lineJoin: 'round',
        },
      };
      const result = mapLineLayerProps(lineLayer);
      expect(result.layer.type).toBe('line');
      expect(result.layer.paint).toEqual({
        'line-color': ['get', 'pv-color-line'],
        'line-opacity': 0.5,
        'line-width': 3,
      });
      expect(result.layer.layout).toHaveProperty('line-cap', 'round');
      expect(result.layer.layout).toHaveProperty('line-join', 'round');
    });
  });

  describe('mapSymbolLayerProps', () => {
    it('should map a symbol layer with a text field', () => {
      const symbolLayer = {
        ...baseLayerConfig,
        configuration: {
          ...baseLayerConfig.configuration,
          type: 'symbol',
          propField: 'name',
          mapFonts: 'Arial Unicode MS Regular',
        },
      };
      const result = mapSymbolLayerProps(symbolLayer);
      expect(result.layer.type).toBe('symbol');
      expect(result.layer.layout).toEqual(
        expect.objectContaining({
          'text-field': ['get', 'name'],
          'text-font': ['Arial Unicode MS Regular'],
        })
      );
      expect(result.layer.paint).toHaveProperty('text-color', [
        'get',
        'pv-color-symbol',
      ]);
    });
  });

  describe('mapCircleLayerProps', () => {
    it('should create a circle layer with a radius expression', () => {
      const circleLayer = {
        ...baseLayerConfig,
        configuration: {
          ...baseLayerConfig.configuration,
          type: 'circle',
          radius: '10',
        },
      };
      const result = mapCircleLayerProps(circleLayer);
      const paintProps = result.layer.paint as CirclePaint;
      expect(result.layer.type).toBe('circle');
      expect(paintProps['circle-radius']).toBeInstanceOf(Array);
      expect(paintProps['circle-radius']).toContain(10);
    });
  });

  describe('mapRasterLayerProps', () => {
    it('should map a raster layer configuration', () => {
      const result = mapRasterLayerProps(baseLayerConfig);
      expect(result.layer.type).toBe('raster');
      expect(result.layer.paint).toEqual({ 'raster-opacity': 0.5 });
    });
  });
});

describe('mapLayerConfigToLayerProps', () => {
  it.each(['fill', 'line', 'circle', 'symbol', 'raster'])(
    'should dispatch to the correct mapper for type "%s"',
    (type) => {
      const layer: MapLayersPlots = {
        id: 'source-1',
        configuration: { key: 'layer-1', type, name: 'Test' },
      };
      const result = mapLayerConfigToLayerProps(layer);
      expect(result.layer.type).toBe(type);
      expect(result.layer.id).toBe('layer-1');
    }
  );

  it('should handle source-less layer types like "background"', () => {
    const layer: MapLayersPlots = {
      id: 'source-1',
      configuration: { key: 'bg-layer', type: 'background', name: 'BG' },
    };
    const result = mapLayerConfigToLayerProps(layer);
    expect(result.layer.type).toBe('background');
    expect(result.layer.id).toBe('bg-layer');
    expect(result.layer).not.toHaveProperty('source');
  });

  it('should return a basic layer object for an unknown type', () => {
    const layer: MapLayersPlots = {
      id: 'source-1',
      configuration: {
        key: 'unknown-layer',
        type: 'some-future-type',
        name: 'Future',
      },
    };
    const result = mapLayerConfigToLayerProps(layer);
    expect(result.layer.type).toBe('some-future-type');
    expect(result.layer.source).toBe('source-1');
  });
});

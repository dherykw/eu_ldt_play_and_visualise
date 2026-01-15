// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { getProcessedMapSource } from '../../../src/utils/mapUtils';
import type { MapSource } from '../../../src/components/Maps/maps.interfaces';
import type { LayerConfig } from '../../../src/components/Maps/maps.interfaces';

describe('getProcessedMapSource', () => {
  it('should return mapSource unchanged with empty features', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'test-source',
        rhfId: 'layer-1',
        configuration: { type: 'fill', color: '#FF5733' },
      } as LayerConfig,
    ];

    const result = getProcessedMapSource(mapSource, layers);

    expect(result).toEqual(mapSource);
  });

  it('should return mapSource unchanged with no applicable layers', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Test Feature' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'other-source',
        rhfId: 'layer-1',
        configuration: { type: 'fill', color: '#FF5733' },
      } as LayerConfig,
    ];

    const result = getProcessedMapSource(mapSource, layers);

    expect(result).toEqual(mapSource);
  });

  it('should return mapSource unchanged when first 3 features already have correct color properties', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Feature 1', 'pv-color-fill': '#FF5733' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [1, 1] },
          properties: { name: 'Feature 2', 'pv-color-fill': '#FF5733' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [2, 2] },
          properties: { name: 'Feature 3', 'pv-color-fill': '#FF5733' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'test-source',
        rhfId: 'layer-1',
        configuration: { type: 'fill', color: '#FF5733' },
      } as LayerConfig,
    ];

    const result = getProcessedMapSource(mapSource, layers);

    expect(result).toEqual(mapSource);
  });

  it('should process mapSource for the first time adding color properties to all features', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Feature 1' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [1, 1] },
          properties: { name: 'Feature 2' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [2, 2] },
          properties: { name: 'Feature 3' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'test-source',
        rhfId: 'layer-1',
        configuration: { type: 'fill', color: '#FF5733' },
      } as LayerConfig,
    ];

    const result = getProcessedMapSource(mapSource, layers);

    expect(result.data).not.toBe(geoJsonData);
    const resultData = result.data as GeoJSON.FeatureCollection;
    expect(resultData.features).toHaveLength(3);
    expect(resultData.features[0].properties?.['pv-color-fill']).toBe('#FF5733');
    expect(resultData.features[1].properties?.['pv-color-fill']).toBe('#FF5733');
    expect(resultData.features[2].properties?.['pv-color-fill']).toBe('#FF5733');
  });

  it('should process features when one feature needs color property update', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Feature 1', 'pv-color-fill': '#FF5733' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [1, 1] },
          properties: { name: 'Feature 2' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'test-source',
        rhfId: 'layer-1',
        configuration: { type: 'fill', color: '#FF5733' },
      } as LayerConfig,
    ];

    const result = getProcessedMapSource(mapSource, layers);

    expect(result.data).not.toBe(geoJsonData);
    expect(
      (result.data as GeoJSON.FeatureCollection).features[0].properties?.['pv-color-fill'],
    ).toBe('#FF5733');
    expect(
      (result.data as GeoJSON.FeatureCollection).features[1].properties?.['pv-color-fill'],
    ).toBe('#FF5733');
  });

  it('should add multiple color properties for multiple layers from same source', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Feature 1' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'buildings-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'buildings-source',
        rhfId: 'layer-1',
        configuration: { type: 'fill', color: '#FF5733' },
      } as LayerConfig,
      {
        id: 'buildings-source',
        rhfId: 'layer-2',
        configuration: { type: 'line', color: '#000000' },
      } as LayerConfig,
    ];

    const result = getProcessedMapSource(mapSource, layers);

    const resultData = result.data as GeoJSON.FeatureCollection;
    expect(resultData.features[0].properties?.['pv-color-fill']).toBe('#FF5733');
    expect(resultData.features[0].properties?.['pv-color-line']).toBe('#000000');
  });

  it('should work correctly with less than 3 features', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Feature 1' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [1, 1] },
          properties: { name: 'Feature 2' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'test-source',
        rhfId: 'layer-1',
        configuration: { type: 'circle', color: '#0000FF' },
      } as LayerConfig,
    ];

    const result = getProcessedMapSource(mapSource, layers);

    const resultData = result.data as GeoJSON.FeatureCollection;
    expect(resultData.features).toHaveLength(2);
    expect(resultData.features[0].properties?.['pv-color-circle']).toBe('#0000FF');
    expect(resultData.features[1].properties?.['pv-color-circle']).toBe('#0000FF');
  });

  it('should maintain immutability of original mapSource', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Feature 1' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [
      {
        id: 'test-source',
        rhfId: 'layer-1',
        configuration: { type: 'fill', color: '#FF5733' },
      } as LayerConfig,
    ];

    const originalMapSourceData = JSON.parse(JSON.stringify(mapSource.data));

    getProcessedMapSource(mapSource, layers);

    expect(mapSource.data).toEqual(originalMapSourceData);
    expect((mapSource.data as GeoJSON.FeatureCollection).features[0].properties).not.toHaveProperty(
      'pv-color-fill',
    );
  });

  it('should return the mapSource with GeoJSON data unchanged when no layers provided', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Test Feature' },
        },
      ],
    };

    const mapSource: MapSource = {
      id: 'test-source',
      type: 'geojson',
      data: geoJsonData,
    };

    const layers: LayerConfig[] = [];

    const result = getProcessedMapSource(mapSource, layers);

    expect(result).toEqual(mapSource);
    expect(result.id).toBe('test-source');
    expect(result.data).toBe(geoJsonData);
  });
});

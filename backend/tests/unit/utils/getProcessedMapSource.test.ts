// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { getProcessedMapSource } from '../../../src/utils/getProcessedMapSource';
import type { MapLayersPlots } from '../../../src/types/map.types';

describe('getProcessedMapSource', () => {
  it('should return data unchanged when data is null', () => {
    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], null, layers);

    expect(result).toBe(null);
  });

  it('should return data unchanged when data is not an object', () => {
    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], 'string data', layers);

    expect(result).toBe('string data');
  });

  it('should return data unchanged when data does not have features property', () => {
    const data = { type: 'object', data: 'test' };
    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], data, layers);

    expect(result).toBe(data);
  });

  it('should return data unchanged when layers array is empty', () => {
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

    const sourceLayer: MapLayersPlots = {
      id: 'test-layer',
      configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
    };

    const result = getProcessedMapSource(sourceLayer, geoJsonData, []);

    expect(result).toBe(geoJsonData);
  });

  it('should return data unchanged with empty features', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    expect(result).not.toBe(geoJsonData);
    expect((result as GeoJSON.FeatureCollection).features).toHaveLength(0);
  });

  it('should return data unchanged when first 3 features already have correct color properties', () => {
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

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    expect(result).toBe(geoJsonData);
  });

  it('should process data for the first time adding color properties to all features', () => {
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

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    expect(result).not.toBe(geoJsonData);
    const resultData = result as GeoJSON.FeatureCollection;
    expect(resultData.features).toHaveLength(3);
    expect(resultData.features[0].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
    expect(resultData.features[1].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
    expect(resultData.features[2].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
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

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
      {
        id: 'other-layer',
        configuration: { key: 'layer-2', type: 'circle', color: '#00FF00' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    expect(result).not.toBe(geoJsonData);
    const resultData = result as GeoJSON.FeatureCollection;
    expect(resultData.features[0].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
    expect(resultData.features[1].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
    expect(
      resultData.features[0].properties?.['pv-color-circle']
    ).toBeUndefined();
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

    const layers: MapLayersPlots[] = [
      {
        id: 'buildings-source',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
      {
        id: 'buildings-source',
        configuration: { key: 'layer-2', type: 'line', color: '#000000' },
      },
    ];

    const result = getProcessedMapSource(
      layers[0],
      geoJsonData,
      layers
    );

    const resultData = result as GeoJSON.FeatureCollection;
    expect(resultData.features[0].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
    expect(resultData.features[0].properties?.['pv-color-line']).toBe(
      '#000000'
    );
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

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'circle', color: '#0000FF' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    const resultData = result as GeoJSON.FeatureCollection;
    expect(resultData.features).toHaveLength(2);
    expect(resultData.features[0].properties?.['pv-color-circle']).toBe(
      '#0000FF'
    );
    expect(resultData.features[1].properties?.['pv-color-circle']).toBe(
      '#0000FF'
    );
  });

  it('should maintain immutability of original data', () => {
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

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const originalData = JSON.parse(JSON.stringify(geoJsonData));

    getProcessedMapSource(layers[0], geoJsonData, layers);

    expect(geoJsonData).toEqual(originalData);
    expect(geoJsonData.features[0].properties).not.toHaveProperty(
      'pv-color-fill'
    );
  });

  it('should handle features with existing properties correctly', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { name: 'Feature 1', customProp: 'value1' },
        },
      ],
    };

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    const resultData = result as GeoJSON.FeatureCollection;
    expect(resultData.features[0].properties?.['name']).toBe('Feature 1');
    expect(resultData.features[0].properties?.['customProp']).toBe('value1');
    expect(resultData.features[0].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
  });

  it('should handle features with null properties', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: null,
        },
      ],
    };

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    const resultData = result as GeoJSON.FeatureCollection;
    expect(resultData.features[0].properties?.['pv-color-fill']).toBe(
      '#FF5733'
    );
  });

  it('should only check first 3 features for early exit optimization', () => {
    const geoJsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { 'pv-color-fill': '#FF5733' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [1, 1] },
          properties: { 'pv-color-fill': '#FF5733' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [2, 2] },
          properties: { 'pv-color-fill': '#FF5733' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [3, 3] },
          properties: { name: 'Feature 4 without color' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [4, 4] },
          properties: { name: 'Feature 5 without color' },
        },
      ],
    };

    const layers: MapLayersPlots[] = [
      {
        id: 'test-layer',
        configuration: { key: 'layer-1', type: 'fill', color: '#FF5733' },
      },
    ];

    const result = getProcessedMapSource(layers[0], geoJsonData, layers);

    expect(result).toBe(geoJsonData);
  });
});

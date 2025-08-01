import { SourceProps, LayerProps } from 'react-map-gl/maplibre';
import {
  mapGenericSourceToSourceProps,
  mapGenericLayerToLayerProps,
} from '../../../src/utils/mapUtils';
import { LayerConfig, SourceConfig } from '../../../src/components/Maps/maps.interfaces';

describe('mapGenericSourceToSourceProps', () => {
  it('should correctly map a geojson source', () => {
    const source: SourceConfig = {
      id: 'test-geojson-source',
      type: 'geojson',
      url: 'http://example.com/geojson',
      configuration: { cluster: true },
    };
    const expected: SourceProps = {
      id: 'test-geojson-source',
      type: 'geojson',
      data: 'http://example.com/geojson',
      cluster: true,
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should correctly map a vector source', () => {
    const source: SourceConfig = {
      id: 'test-vector-source',
      type: 'vector',
      url: 'http://example.com/vector',
      configuration: { tiles: ['http://example.com/tiles/{z}/{x}/{y}.pbf'] },
    };
    const expected: SourceProps = {
      id: 'test-vector-source',
      type: 'vector',
      url: 'http://example.com/vector',
      tiles: ['http://example.com/tiles/{z}/{x}/{y}.pbf'],
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should default to geojson type if source type is unknown', () => {
    const source: SourceConfig = {
      id: 'test-unknown-source',
      type: 'unknown' as 'geojson', // Cast to satisfy type, but test unknown behavior
      url: 'http://example.com/unknown',
      configuration: {},
    };
    const expected: SourceProps = {
      id: 'test-unknown-source',
      type: 'geojson',
      data: 'http://example.com/unknown',
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should handle empty configuration', () => {
    const source: SourceConfig = {
      id: 'test-empty-config',
      type: 'geojson',
      url: 'http://example.com/empty',
      configuration: {},
    };
    const expected: SourceProps = {
      id: 'test-empty-config',
      type: 'geojson',
      data: 'http://example.com/empty',
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should handle undefined configuration', () => {
    const source: SourceConfig = {
      id: 'test-undefined-config',
      type: 'geojson',
      url: 'http://example.com/undefined',
      configuration: undefined,
    };
    const expected: SourceProps = {
      id: 'test-undefined-config',
      type: 'geojson',
      data: 'http://example.com/undefined',
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });
});

describe('mapGenericLayerToLayerProps', () => {
  it('should correctly map a layer without a source (background type)', () => {
    const layer: LayerConfig = {
      id: 'test-background-layer',
      type: 'background',
      source: 'some-source-id',
      configuration: { paint: { 'background-color': '#fff' } },
    };
    const expected: LayerProps = {
      id: 'test-background-layer',
      type: 'background',
      paint: { 'background-color': '#fff' },
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should correctly map a layer without a source (custom type)', () => {
    const layer: LayerConfig = {
      id: 'test-custom-layer',
      type: 'custom',
      source: 'some-source-id',
      configuration: { render: () => {} },
    };
    const expected: LayerProps = {
      id: 'test-custom-layer',
      type: 'custom',
      render: expect.any(Function),
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should correctly map a layer with a source (fill type)', () => {
    const layer: LayerConfig = {
      id: 'test-fill-layer',
      type: 'fill',
      source: 'geojson-source',
      configuration: { paint: { 'fill-color': 'red' } },
    };
    const expected: LayerProps = {
      id: 'test-fill-layer',
      type: 'fill',
      source: 'geojson-source',
      paint: { 'fill-color': 'red' },
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should handle empty configuration', () => {
    const layer: LayerConfig = {
      id: 'test-empty-config-layer',
      type: 'line',
      source: 'vector-source',
      configuration: {},
    };
    const expected: LayerProps = {
      id: 'test-empty-config-layer',
      type: 'line',
      source: 'vector-source',
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should handle undefined configuration', () => {
    const layer: LayerConfig = {
      id: 'test-undefined-config-layer',
      type: 'line',
      source: 'vector-source',
      configuration: undefined,
    };
    const expected: LayerProps = {
      id: 'test-undefined-config-layer',
      type: 'line',
      source: 'vector-source',
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });
});

import { LayerProps } from 'react-map-gl/maplibre';
import mapGenericLayerToLayerProps from '../../../src/utils/mapUtils';
import { LayerConfig } from '../../../src/components/Maps/maps.interfaces';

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

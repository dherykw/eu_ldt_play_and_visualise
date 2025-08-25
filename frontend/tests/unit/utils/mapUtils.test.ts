import { LayerProps } from 'react-map-gl/maplibre';
import { LayerConfig } from '../../../src/components/Maps/maps.interfaces';
import { mapLayerConfigToLayerProps } from '../../../src/utils/mapUtils';

describe('mapLayerConfigToLayerProps', () => {
  it('should correctly map LayerConfig to LayerProps for a "fill" layer', () => {
    const layerConfig: LayerConfig = {
      id: 'fill-source-id',
      rhfId: 'rhf-fill-id',
      configuration: {
        type: 'fill',
        color: '#FF0000',
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-fill-id',
      type: 'fill',
      source: 'fill-source-id',
      paint: {
        'fill-color': '#FF0000',
        'fill-opacity': 0.8,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default opacity for "fill" layer if opacity is not provided', () => {
    const layerConfig: LayerConfig = {
      id: 'fill-source-id-no-opacity',
      rhfId: 'rhf-fill-id-no-opacity',
      configuration: {
        type: 'fill',
        color: '#FF0000',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-fill-id-no-opacity',
      type: 'fill',
      source: 'fill-source-id-no-opacity',
      paint: {
        'fill-color': '#FF0000',
        'fill-opacity': 1,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default color for "fill" layer if color is not provided', () => {
    const layerConfig: LayerConfig = {
      id: 'fill-source-id-no-color',
      rhfId: 'rhf-fill-id-no-color',
      configuration: {
        type: 'fill',
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-fill-id-no-color',
      type: 'fill',
      source: 'fill-source-id-no-color',
      paint: {
        'fill-color': '#000000',
        'fill-opacity': 0.8,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should correctly map LayerConfig to LayerProps for a "line" layer', () => {
    const layerConfig: LayerConfig = {
      id: 'line-source-id',
      rhfId: 'rhf-line-id',
      configuration: {
        type: 'line',
        color: '#0000FF',
        width: '2',
        opacity: '100',
        visibility: 'true',
        lineCap: 'round',
        lineJoin: 'bevel',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-line-id',
      type: 'line',
      source: 'line-source-id',
      paint: {
        'line-color': '#0000FF',
        'line-width': 2,
        'line-opacity': 1,
      },
      layout: {
        visibility: 'visible',
        'line-cap': 'round',
        'line-join': 'bevel',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default values for "line" layer if properties are not provided', () => {
    const layerConfig: LayerConfig = {
      id: 'line-source-id-no-props',
      rhfId: 'rhf-line-id-no-props',
      configuration: {
        type: 'line',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-line-id-no-props',
      type: 'line',
      source: 'line-source-id-no-props',
      paint: {
        'line-color': '#000000',
        'line-width': 1,
        'line-opacity': 1,
      },
      layout: {
        visibility: 'visible',
        'line-cap': 'butt',
        'line-join': 'miter',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default opacity for "fill" layer if opacity is invalid string', () => {
    const layerConfigInvalid: LayerConfig = {
      id: 'fill-source-id-invalid',
      rhfId: 'rhf-fill-id-invalid',
      configuration: {
        type: 'fill',
        color: '#FF0000',
        opacity: 'abc', // Test invalid string opacity
        visibility: 'true',
      },
    };

    const expectedLayerPropsInvalid = {
      id: 'rhf-fill-id-invalid',
      type: 'fill',
      source: 'fill-source-id-invalid',
      paint: {
        'fill-color': '#FF0000',
        'fill-opacity': 1, // Expect default opacity
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfigInvalid)).toEqual(expectedLayerPropsInvalid);
  });

  it('should omit properties for "symbol" layer if not provided', () => {
    const layerConfig: LayerConfig = {
      id: 'symbol-source-id-no-props',
      rhfId: 'rhf-symbol-id-no-props',
      configuration: {
        type: 'symbol',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-symbol-id-no-props',
      type: 'symbol',
      source: 'symbol-source-id-no-props',
      paint: {
        'icon-opacity': 1,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default color for "fill" layer if color is empty string', () => {
    const layerConfig: LayerConfig = {
      id: 'fill-source-id',
      rhfId: 'rhf-fill-id',
      configuration: {
        type: 'fill',
        color: '', // Test empty string color
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-fill-id',
      type: 'fill',
      source: 'fill-source-id',
      paint: {
        'fill-color': '#000000', // Expect default color
        'fill-opacity': 0.8,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default values for "circle" layer if properties are not provided', () => {
    const layerConfig: LayerConfig = {
      id: 'circle-source-id-no-props',
      rhfId: 'rhf-circle-id-no-props',
      configuration: {
        type: 'circle',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-circle-id-no-props',
      type: 'circle',
      source: 'circle-source-id-no-props',
      paint: {
        'circle-color': '#000000',
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 1, 3, 5],
        'circle-opacity': 1,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should correctly map LayerConfig to LayerProps for a "symbol" layer', () => {
    const layerConfig: LayerConfig = {
      id: 'symbol-source-id',
      rhfId: 'rhf-symbol-id',
      configuration: {
        type: 'symbol',
        opacity: '90',
        textColor: '#FFFFFF',
        visibility: 'true',
        iconImage: 'marker-15',
        textField: '{name}',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-symbol-id',
      type: 'symbol',
      source: 'symbol-source-id',
      paint: {
        'icon-opacity': 0.9,
        'text-color': '#FFFFFF',
      },
      layout: {
        visibility: 'visible',
        'icon-image': 'marker-15',
        'text-field': '{name}',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default values for "line" layer if properties are invalid or empty strings', () => {
    const layerConfig: LayerConfig = {
      id: 'line-source-id',
      rhfId: 'rhf-line-id',
      configuration: {
        type: 'line',
        color: '', // Test empty string color
        width: 'invalid', // Test invalid width string
        opacity: 'abc', // Test invalid opacity string
        visibility: 'true',
        lineCap: '', // Test empty string lineCap
        lineJoin: '', // Test empty string lineJoin
      },
    };

    const expectedLayerProps = {
      id: 'rhf-line-id',
      type: 'line',
      source: 'line-source-id',
      paint: {
        'line-color': '#000000', // Expect default color
        'line-width': 1, // Expect default width
        'line-opacity': 1, // Expect default opacity
      },
      layout: {
        visibility: 'visible',
        'line-cap': 'butt', // Expect default line-cap
        'line-join': 'miter', // Expect default line-join
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should correctly map LayerConfig to LayerProps for a "circle" layer', () => {
    const layerConfig: LayerConfig = {
      id: 'circle-source-id',
      rhfId: 'rhf-circle-id',
      configuration: {
        type: 'circle',
        color: '#00FF00',
        radius: '5',
        opacity: '100',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-circle-id',
      type: 'circle',
      source: 'circle-source-id',
      paint: {
        'circle-color': '#00FF00',
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 1, 3, 5],
        'circle-opacity': 1,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should omit properties for "symbol" layer if empty or invalid strings', () => {
    const layerConfig: LayerConfig = {
      id: 'symbol-source-id',
      rhfId: 'rhf-symbol-id',
      configuration: {
        type: 'symbol',
        opacity: 'abc', // Test invalid opacity string
        textColor: '', // Test empty string textColor
        visibility: 'true',
        iconImage: '', // Test empty string iconImage
        textField: '', // Test empty string textField
      },
    };

    const expectedLayerProps = {
      id: 'rhf-symbol-id',
      type: 'symbol',
      source: 'symbol-source-id',
      paint: {
        'icon-opacity': 1, // Expect default opacity
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should correctly map LayerConfig to LayerProps for a "raster" layer', () => {
    const layerConfig: LayerConfig = {
      id: 'raster-source-id',
      rhfId: 'rhf-raster-id',
      configuration: {
        type: 'raster',
        opacity: '70',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-raster-id',
      type: 'raster',
      source: 'raster-source-id',
      paint: {
        'raster-opacity': 0.7,
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default values for "circle" layer if properties are invalid or empty strings', () => {
    const layerConfig: LayerConfig = {
      id: 'circle-source-id',
      rhfId: 'rhf-circle-id',
      configuration: {
        type: 'circle',
        color: '', // Test empty string color
        radius: 'invalid', // Test invalid radius string
        opacity: 'abc', // Test invalid opacity string
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'rhf-circle-id',
      type: 'circle',
      source: 'circle-source-id',
      paint: {
        'circle-color': '#000000', // Expect default color
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 1, 3, 5], // Expect default radius
        'circle-opacity': 1, // Expect default opacity
      },
      layout: {
        visibility: 'visible',
      },
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should correctly map properties and exclude source for a "background" layer type', () => {
    const layerConfig: LayerConfig = {
      id: 'background-layer-id',
      rhfId: 'rhf-background-id',
      configuration: {
        type: 'background',
      },
    };
    const expectedLayerProps = {
      id: 'rhf-background-id',
      type: 'background',
    };
    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should correctly map properties and exclude source for a "custom" layer type', () => {
    const layerConfig: LayerConfig = {
      id: 'custom-layer-id',
      rhfId: 'rhf-custom-id',
      configuration: {
        type: 'custom',
      },
    };
    const expectedLayerProps = {
      id: 'rhf-custom-id',
      type: 'custom',
    };
    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should handle unsupported layer types gracefully', () => {
    const layerConfig: LayerConfig = {
      id: 'unsupported-id',
      rhfId: 'rhf-unsupported-id',
      configuration: { type: 'unsupported' as unknown as LayerProps['type'] },
    };
    const result = mapLayerConfigToLayerProps(layerConfig);
    expect(result).toEqual({
      id: 'rhf-unsupported-id',
      type: 'unsupported',
      source: 'unsupported-id',
    });
  });
});

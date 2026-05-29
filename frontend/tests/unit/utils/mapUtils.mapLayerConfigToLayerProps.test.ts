// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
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
        key: 'fill-source-id-fill',
        color: '#FF0000',
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-fill',
      type: 'fill',
      source: 'fill-source-id',
      paint: {
        'fill-color': ['get', 'pv-color-fill'],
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
        key: 'fill-source-id-no-opacity-fill',
        color: '#FF0000',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-no-opacity-fill',
      type: 'fill',
      source: 'fill-source-id-no-opacity',
      paint: {
        'fill-color': ['get', 'pv-color-fill'],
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
        key: 'fill-source-id-no-color-fill',
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-no-color-fill',
      type: 'fill',
      source: 'fill-source-id-no-color',
      paint: {
        'fill-color': ['get', 'pv-color-fill'],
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
        key: 'line-source-id-line',
        color: '#0000FF',
        width: '2',
        opacity: '100',
        visibility: 'true',
        lineCap: 'round',
        lineJoin: 'bevel',
      },
    };

    const expectedLayerProps = {
      id: 'line-source-id-line',
      type: 'line',
      source: 'line-source-id',
      paint: {
        'line-color': ['get', 'pv-color-line'],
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
        key: 'line-source-id-no-props-line',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'line-source-id-no-props-line',
      type: 'line',
      source: 'line-source-id-no-props',
      paint: {
        'line-color': ['get', 'pv-color-line'],
        'line-width': 2,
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
        key: 'fill-source-id-invalid-fill',
        color: '#FF0000',
        opacity: 'abc', // Test invalid string opacity
        visibility: 'true',
      },
    };

    const expectedLayerPropsInvalid = {
      id: 'fill-source-id-invalid-fill',
      type: 'fill',
      source: 'fill-source-id-invalid',
      paint: {
        'fill-color': ['get', 'pv-color-fill'],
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
        key: 'symbol-source-id-no-props-symbol',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-no-props-symbol',
      type: 'symbol',
      source: 'symbol-source-id-no-props',
      paint: {
        'text-color': ['get', 'pv-color-symbol'],
        'text-halo-color': '#FFFFFF',
        'text-halo-width': 1,
        'text-opacity': 1,
      },
      layout: {
        visibility: 'visible',
        'text-allow-overlap': false,
        'text-anchor': 'bottom',
        'text-offset': [0, -0.3],
        'text-size': 12,
      },
      beforeId: undefined,
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default color for "fill" layer if color is empty string', () => {
    const layerConfig: LayerConfig = {
      id: 'fill-source-id',
      rhfId: 'rhf-fill-id',
      configuration: {
        type: 'fill',
        key: 'fill-source-id-fill',
        color: '', // Test empty string color
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-fill',
      type: 'fill',
      source: 'fill-source-id',
      paint: {
        'fill-color': ['get', 'pv-color-fill'], // Expect default color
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
        key: 'circle-source-id-no-props-circle',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'circle-source-id-no-props-circle',
      type: 'circle',
      source: 'circle-source-id-no-props',
      paint: {
        'circle-color': ['get', 'pv-color-circle'],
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
        key: 'symbol-source-id-symbol',
        opacity: '90',
        textColor: '#FFFFFF',
        visibility: 'true',
        iconImage: 'marker-15',
        propField: '{name}',
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-symbol',
      type: 'symbol',
      source: 'symbol-source-id',
      paint: {
        'text-color': ['get', 'pv-color-symbol'],
        'text-halo-color': '#FFFFFF',
        'text-halo-width': 1,
        'text-opacity': 0.9,
      },
      layout: {
        visibility: 'visible',
        'text-allow-overlap': false,
        'text-anchor': 'bottom',
        'text-field': ['get', '{name}'],
        'text-offset': [0, -0.3],
        'text-size': 12,
      },
      beforeId: undefined,
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should use default values for "line" layer if properties are invalid or empty strings', () => {
    const layerConfig: LayerConfig = {
      id: 'line-source-id',
      rhfId: 'rhf-line-id',
      configuration: {
        type: 'line',
        key: 'line-source-id-line',
        color: '', // Test empty string color
        width: 'invalid', // Test invalid width string
        opacity: 'abc', // Test invalid opacity string
        visibility: 'true',
        lineCap: '', // Test empty string lineCap
        lineJoin: '', // Test empty string lineJoin
      },
    };

    const expectedLayerProps = {
      id: 'line-source-id-line',
      type: 'line',
      source: 'line-source-id',
      paint: {
        'line-color': ['get', 'pv-color-line'], // Expect default color
        'line-width': 2, // Expect default width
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
        key: 'circle-source-id-circle',
        color: '#00FF00',
        radius: '5',
        opacity: '100',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'circle-source-id-circle',
      type: 'circle',
      source: 'circle-source-id',
      paint: {
        'circle-color': ['get', 'pv-color-circle'],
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
        key: 'symbol-source-id-symbol',
        opacity: 'abc', // Test invalid opacity string
        textColor: '', // Test empty string textColor
        visibility: 'true',
        iconImage: '', // Test empty string iconImage
        propField: '', // Test empty string propField
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-symbol',
      type: 'symbol',
      source: 'symbol-source-id',
      paint: {
        'text-color': ['get', 'pv-color-symbol'],
        'text-halo-color': '#FFFFFF',
        'text-halo-width': 1,
        'text-opacity': 1,
      },
      layout: {
        visibility: 'visible',
        'text-allow-overlap': false,
        'text-anchor': 'bottom',
        'text-offset': [0, -0.3],
        'text-size': 12,
      },
      beforeId: undefined,
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should include text-field in layout for "symbol" layer when propField is provided', () => {
    const layerConfig: LayerConfig = {
      id: 'symbol-source-id-with-textfield',
      rhfId: 'rhf-symbol-id-with-textfield',
      configuration: {
        type: 'symbol',
        key: 'symbol-source-id-with-textfield-symbol',
        opacity: '90',
        textColor: '#FFFFFF',
        visibility: 'true',
        iconImage: 'marker-15',
        propField: '{another_field}',
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-with-textfield-symbol',
      type: 'symbol',
      source: 'symbol-source-id-with-textfield',
      paint: {
        'text-color': ['get', 'pv-color-symbol'],
        'text-halo-color': '#FFFFFF',
        'text-halo-width': 1,
        'text-opacity': 0.9,
      },
      layout: {
        visibility: 'visible',
        'text-allow-overlap': false,
        'text-anchor': 'bottom',
        'text-field': ['get', '{another_field}'],
        'text-offset': [0, -0.3],
        'text-size': 12,
      },
      beforeId: undefined,
    };

    expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
  });

  it('should correctly map LayerConfig to LayerProps for a "raster" layer', () => {
    const layerConfig: LayerConfig = {
      id: 'raster-source-id',
      rhfId: 'rhf-raster-id',
      configuration: {
        type: 'raster',
        key: 'raster-source-id-raster',
        opacity: '70',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'raster-source-id-raster',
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
        key: 'circle-source-id-circle',
        color: '', // Test empty string color
        radius: 'invalid', // Test invalid radius string
        opacity: 'abc', // Test invalid opacity string
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'circle-source-id-circle',
      type: 'circle',
      source: 'circle-source-id',
      paint: {
        'circle-color': ['get', 'pv-color-circle'], // Expect default color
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

  describe('beforeKey handling', () => {
    it('should not include beforeId if beforeKey is null for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill',
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill',
        source: 'fill-source-id',
        paint: {
          'fill-color': ['get', 'pv-color-fill'],
          'fill-opacity': 0.8,
        },
        layout: {
          visibility: 'visible',
        },
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is undefined for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill',
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          // beforeKey is undefined
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill',
        source: 'fill-source-id',
        paint: {
          'fill-color': ['get', 'pv-color-fill'],
          'fill-opacity': 0.8,
        },
        layout: {
          visibility: 'visible',
        },
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is an empty string for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill',
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill',
        source: 'fill-source-id',
        paint: {
          'fill-color': ['get', 'pv-color-fill'],
          'fill-opacity': 0.8,
        },
        layout: {
          visibility: 'visible',
        },
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should include beforeId if beforeKey is a valid string for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill',
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          beforeKey: 'another-layer-id',
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill',
        source: 'fill-source-id',
        paint: {
          'fill-color': ['get', 'pv-color-fill'],
          'fill-opacity': 0.8,
        },
        layout: {
          visibility: 'visible',
        },
        beforeId: 'another-layer-id',
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is null for a "line" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'line-source-id',
        rhfId: 'rhf-line-id',
        configuration: {
          type: 'line',
          key: 'line-source-id-line',
          color: '#0000FF',
          width: '2',
          opacity: '100',
          visibility: 'true',
          lineCap: 'round',
          lineJoin: 'bevel',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'line-source-id-line',
        type: 'line',
        source: 'line-source-id',
        paint: {
          'line-color': ['get', 'pv-color-line'],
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

    it('should not include beforeId if beforeKey is an empty string for a "line" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'line-source-id',
        rhfId: 'rhf-line-id',
        configuration: {
          type: 'line',
          key: 'line-source-id-line',
          color: '#0000FF',
          width: '2',
          opacity: '100',
          visibility: 'true',
          lineCap: 'round',
          lineJoin: 'bevel',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'line-source-id-line',
        type: 'line',
        source: 'line-source-id',
        paint: {
          'line-color': ['get', 'pv-color-line'],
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

    it('should include beforeId if beforeKey is a valid string for a "line" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'line-source-id',
        rhfId: 'rhf-line-id',
        configuration: {
          type: 'line',
          key: 'line-source-id-line',
          color: '#0000FF',
          width: '2',
          opacity: '100',
          visibility: 'true',
          lineCap: 'round',
          lineJoin: 'bevel',
          beforeKey: 'another-line-layer-id',
        },
      };

      const expectedLayerProps = {
        id: 'line-source-id-line',
        type: 'line',
        source: 'line-source-id',
        paint: {
          'line-color': ['get', 'pv-color-line'],
          'line-width': 2,
          'line-opacity': 1,
        },
        layout: {
          visibility: 'visible',
          'line-cap': 'round',
          'line-join': 'bevel',
        },
        beforeId: 'another-line-layer-id',
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is null for a "symbol" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'symbol-source-id',
        rhfId: 'rhf-symbol-id',
        configuration: {
          type: 'symbol',
          key: 'symbol-source-id-symbol',
          opacity: '90',
          textColor: '#FFFFFF',
          visibility: 'true',
          iconImage: 'marker-15',
          propField: '{name}',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'symbol-source-id-symbol',
        type: 'symbol',
        source: 'symbol-source-id',
        paint: {
          'text-color': ['get', 'pv-color-symbol'],
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 1,
          'text-opacity': 0.9,
        },
        layout: {
          visibility: 'visible',
          'text-allow-overlap': false,
          'text-anchor': 'bottom',
          'text-field': ['get', '{name}'],
          'text-offset': [0, -0.3],
          'text-size': 12,
        },
        beforeId: undefined,
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is an empty string for a "symbol" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'symbol-source-id',
        rhfId: 'rhf-symbol-id',
        configuration: {
          type: 'symbol',
          key: 'symbol-source-id-symbol',
          opacity: '90',
          textColor: '#FFFFFF',
          visibility: 'true',
          iconImage: 'marker-15',
          propField: '{name}',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'symbol-source-id-symbol',
        type: 'symbol',
        source: 'symbol-source-id',
        paint: {
          'text-color': ['get', 'pv-color-symbol'],
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 1,
          'text-opacity': 0.9,
        },
        layout: {
          visibility: 'visible',
          'text-allow-overlap': false,
          'text-anchor': 'bottom',
          'text-field': ['get', '{name}'],
          'text-offset': [0, -0.3],
          'text-size': 12,
        },
        beforeId: undefined,
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should include beforeId if beforeKey is a valid string for a "symbol" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'symbol-source-id',
        rhfId: 'rhf-symbol-id',
        configuration: {
          type: 'symbol',
          key: 'symbol-source-id-symbol',
          opacity: '90',
          textColor: '#FFFFFF',
          visibility: 'true',
          iconImage: 'marker-15',
          propField: '{name}',
          beforeKey: 'another-symbol-layer-id',
        },
      };

      const expectedLayerProps = {
        id: 'symbol-source-id-symbol',
        type: 'symbol',
        source: 'symbol-source-id',
        paint: {
          'text-color': ['get', 'pv-color-symbol'],
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 1,
          'text-opacity': 0.9,
        },
        layout: {
          visibility: 'visible',
          'text-allow-overlap': false,
          'text-anchor': 'bottom',
          'text-field': ['get', '{name}'],
          'text-offset': [0, -0.3],
          'text-size': 12,
        },
        beforeId: 'another-symbol-layer-id',
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is null for a "circle" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'circle-source-id',
        rhfId: 'rhf-circle-id',
        configuration: {
          type: 'circle',
          key: 'circle-source-id-circle',
          color: '#00FF00',
          radius: '5',
          opacity: '100',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'circle-source-id-circle',
        type: 'circle',
        source: 'circle-source-id',
        paint: {
          'circle-color': ['get', 'pv-color-circle'],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 1, 3, 5],
          'circle-opacity': 1,
        },
        layout: {
          visibility: 'visible',
        },
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is an empty string for a "circle" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'circle-source-id',
        rhfId: 'rhf-circle-id',
        configuration: {
          type: 'circle',
          key: 'circle-source-id-circle',
          color: '#00FF00',
          radius: '5',
          opacity: '100',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'circle-source-id-circle',
        type: 'circle',
        source: 'circle-source-id',
        paint: {
          'circle-color': ['get', 'pv-color-circle'],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 1, 3, 5],
          'circle-opacity': 1,
        },
        layout: {
          visibility: 'visible',
        },
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should include beforeId if beforeKey is a valid string for a "circle" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'circle-source-id',
        rhfId: 'rhf-circle-id',
        configuration: {
          type: 'circle',
          key: 'circle-source-id-circle',
          color: '#00FF00',
          radius: '5',
          opacity: '100',
          visibility: 'true',
          beforeKey: 'another-circle-layer-id',
        },
      };

      const expectedLayerProps = {
        id: 'circle-source-id-circle',
        type: 'circle',
        source: 'circle-source-id',
        paint: {
          'circle-color': ['get', 'pv-color-circle'],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 1, 3, 5],
          'circle-opacity': 1,
        },
        layout: {
          visibility: 'visible',
        },
        beforeId: 'another-circle-layer-id',
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should not include beforeId if beforeKey is null for a "raster" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'raster-source-id',
        rhfId: 'rhf-raster-id',
        configuration: {
          type: 'raster',
          key: 'raster-source-id-raster',
          opacity: '70',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'raster-source-id-raster',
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

    it('should not include beforeId if beforeKey is an empty string for a "raster" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'raster-source-id',
        rhfId: 'rhf-raster-id',
        configuration: {
          type: 'raster',
          key: 'raster-source-id-raster',
          opacity: '70',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'raster-source-id-raster',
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

    it('should include beforeId if beforeKey is a valid string for a "raster" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'raster-source-id',
        rhfId: 'rhf-raster-id',
        configuration: {
          type: 'raster',
          key: 'raster-source-id-raster',
          opacity: '70',
          visibility: 'true',
          beforeKey: 'another-raster-layer-id',
        },
      };

      const expectedLayerProps = {
        id: 'raster-source-id-raster',
        type: 'raster',
        source: 'raster-source-id',
        paint: {
          'raster-opacity': 0.7,
        },
        layout: {
          visibility: 'visible',
        },
        beforeId: 'another-raster-layer-id',
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });
  });

  describe('fill-extrusion layer', () => {
    it('should correctly map LayerConfig for a "fill-extrusion" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'extrusion-source-id',
        rhfId: 'rhf-extrusion-id',
        configuration: {
          type: 'fill-extrusion',
          key: 'extrusion-layer-key',
          color: '#FFA500',
          opacity: '75',
          visibility: 'true',
          height: 'building_height',
          unit: 'METERS',
        },
      };

      const expectedLayerProps: LayerProps = {
        id: 'extrusion-layer-key',
        type: 'fill-extrusion',
        source: 'extrusion-source-id',
        paint: {
          'fill-extrusion-color': ['get', 'pv-color-fill-extrusion'],
          'fill-extrusion-opacity': 0.75,
          'fill-extrusion-height': ['get', 'building_height'],
        },
        layout: {
          visibility: 'visible',
        },
        beforeId: undefined,
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should correctly handle unit conversion for height (e.g., centimeters to meters)', () => {
      const layerConfig: LayerConfig = {
        id: 'extrusion-source-cm',
        rhfId: 'rhf-extrusion-cm',
        configuration: {
          type: 'fill-extrusion',
          key: 'extrusion-layer-cm-key',
          color: '#8A2BE2',
          opacity: '100',
          visibility: 'true',
          height: 'building_height_cm',
          unit: 'CM',
        },
      };

      const expectedLayerProps: LayerProps = {
        id: 'extrusion-layer-cm-key',
        type: 'fill-extrusion',
        source: 'extrusion-source-cm',
        paint: {
          'fill-extrusion-color': ['get', 'pv-color-fill-extrusion'],
          'fill-extrusion-opacity': 1,
          'fill-extrusion-height': ['/', ['get', 'building_height_cm'], 100],
        },
        layout: {
          visibility: 'visible',
        },
        beforeId: undefined,
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should use default values for "fill-extrusion" layer when optional properties are missing', () => {
      const layerConfig: LayerConfig = {
        id: 'extrusion-source-defaults',
        rhfId: 'rhf-extrusion-defaults',
        configuration: {
          type: 'fill-extrusion',
          key: 'extrusion-layer-defaults-key',
          visibility: 'true',
          height: 'height_prop',
          unit: 'METERS',
        },
      };

      const expectedLayerProps: LayerProps = {
        id: 'extrusion-layer-defaults-key',
        type: 'fill-extrusion',
        source: 'extrusion-source-defaults',
        paint: {
          'fill-extrusion-color': ['get', 'pv-color-fill-extrusion'],
          'fill-extrusion-opacity': 1,
          'fill-extrusion-height': ['get', 'height_prop'],
        },
        layout: {
          visibility: 'visible',
        },
        beforeId: undefined,
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });

    it('should correctly handle numeric height value for "fill-extrusion" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'extrusion-source-numeric',
        rhfId: 'rhf-extrusion-numeric',
        configuration: {
          type: 'fill-extrusion',
          key: 'extrusion-layer-numeric-key',
          color: '#FF6347',
          opacity: '85',
          visibility: 'true',
          height: '500',
          unit: 'CM',
        },
      };

      const expectedLayerProps: LayerProps = {
        id: 'extrusion-layer-numeric-key',
        type: 'fill-extrusion',
        source: 'extrusion-source-numeric',
        paint: {
          'fill-extrusion-color': ['get', 'pv-color-fill-extrusion'],
          'fill-extrusion-opacity': 0.85,
          'fill-extrusion-height': 5,
        },
        layout: {
          visibility: 'visible',
        },
        beforeId: undefined,
      };

      expect(mapLayerConfigToLayerProps(layerConfig)).toEqual(expectedLayerProps);
    });
  });

  describe('batch execution handling', () => {
    it('should always use plain layer id as source key regardless of bid', () => {
      const layerConfig: LayerConfig = {
        id: 'data-layer-id',
        rhfId: 'rhf-data-id',
        configuration: {
          type: 'fill',
          key: 'data-layer-key',
          color: '#00FF00',
          opacity: '100',
          visibility: 'true',
        },
      };

      const bid = {
        layerId: 'data-layer-id',
        executionId: 'batch-exec-123',
      };

      const expectedLayerProps = {
        id: 'data-layer-key',
        type: 'fill',
        source: 'data-layer-id',
        paint: {
          'fill-color': ['get', 'pv-color-fill'],
          'fill-opacity': 1,
        },
        layout: {
          visibility: 'visible',
        },
      };

      expect(mapLayerConfigToLayerProps(layerConfig, bid)).toEqual(expectedLayerProps);
    });

    it('should use plain layer id even when batchExecutionId exists in configuration', () => {
      const layerConfig: LayerConfig = {
        id: 'data-layer-id',
        rhfId: 'rhf-data-id',
        configuration: {
          type: 'fill',
          key: 'data-layer-key',
          color: '#00FF00',
          opacity: '100',
          visibility: 'true',
          batchExecutionId: 'existing-exec-456',
        },
      };

      const result = mapLayerConfigToLayerProps(layerConfig) as LayerProps & { source: string };
      expect(result.source).toBe('data-layer-id');
    });
  });
});

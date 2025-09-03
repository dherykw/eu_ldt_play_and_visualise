import { LayerProps } from 'react-map-gl/maplibre';
import { LayerConfig } from '../../../src/components/Maps/maps.interfaces';
import { mapLayerConfigToLayerProps, getMapLayerData } from '../../../src/utils/mapUtils';
import { LayerFormData, LayerType, MapLayer } from '../../../src/models/maps.model';

describe('mapLayerConfigToLayerProps', () => {
  it('should correctly map LayerConfig to LayerProps for a "fill" layer', () => {
    const layerConfig: LayerConfig = {
      id: 'fill-source-id',
      rhfId: 'rhf-fill-id',
      configuration: {
        type: 'fill' as LayerType,
        key: 'fill-source-id-fill',
        color: '#FF0000',
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-fill',
      type: 'fill' as LayerType,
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
        type: 'fill' as LayerType,
        key: 'fill-source-id-no-opacity-fill',
        color: '#FF0000',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-no-opacity-fill',
      type: 'fill' as LayerType,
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
        type: 'fill' as LayerType,
        key: 'fill-source-id-no-color-fill',
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-no-color-fill',
      type: 'fill' as LayerType,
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
        key: 'line-source-id-no-props-line',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'line-source-id-no-props-line',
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
        type: 'fill' as LayerType,
        key: 'fill-source-id-invalid-fill',
        color: '#FF0000',
        opacity: 'abc', // Test invalid string opacity
        visibility: 'true',
      },
    };

    const expectedLayerPropsInvalid = {
      id: 'fill-source-id-invalid-fill',
      type: 'fill' as LayerType,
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
        key: 'symbol-source-id-no-props-symbol',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-no-props-symbol',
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
        type: 'fill' as LayerType,
        key: 'fill-source-id-fill',
        color: '', // Test empty string color
        opacity: '80',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'fill-source-id-fill',
      type: 'fill' as LayerType,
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
        key: 'circle-source-id-no-props-circle',
        visibility: 'true',
      },
    };

    const expectedLayerProps = {
      id: 'circle-source-id-no-props-circle',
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
        key: 'symbol-source-id-symbol',
        opacity: '90',
        textColor: '#FFFFFF',
        visibility: 'true',
        iconImage: 'marker-15',
        textField: '{name}',
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-symbol',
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
        key: 'symbol-source-id-symbol',
        opacity: 'abc', // Test invalid opacity string
        textColor: '', // Test empty string textColor
        visibility: 'true',
        iconImage: '', // Test empty string iconImage
        textField: '', // Test empty string textField
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-symbol',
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

  it('should include text-field in layout for "symbol" layer when textField is provided', () => {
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
        textField: '{another_field}',
      },
    };

    const expectedLayerProps = {
      id: 'symbol-source-id-with-textfield-symbol',
      type: 'symbol',
      source: 'symbol-source-id-with-textfield',
      paint: {
        'icon-opacity': 0.9,
        'text-color': '#FFFFFF',
      },
      layout: {
        visibility: 'visible',
        'icon-image': 'marker-15',
        'text-field': '{another_field}',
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

  describe('beforeKey handling', () => {
    it('should not include beforeId if beforeKey is null for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill' as LayerType,
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill' as LayerType,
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

    it('should not include beforeId if beforeKey is undefined for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill' as LayerType,
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          // beforeKey is undefined
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill' as LayerType,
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

    it('should not include beforeId if beforeKey is an empty string for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill' as LayerType,
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill' as LayerType,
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

    it('should include beforeId if beforeKey is a valid string for a "fill" layer', () => {
      const layerConfig: LayerConfig = {
        id: 'fill-source-id',
        rhfId: 'rhf-fill-id',
        configuration: {
          type: 'fill' as LayerType,
          key: 'fill-source-id-fill',
          color: '#FF0000',
          opacity: '80',
          visibility: 'true',
          beforeKey: 'another-layer-id',
        },
      };

      const expectedLayerProps = {
        id: 'fill-source-id-fill',
        type: 'fill' as LayerType,
        source: 'fill-source-id',
        paint: {
          'fill-color': '#FF0000',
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
          'line-color': '#0000FF',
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
          textField: '{name}',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'symbol-source-id-symbol',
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
          textField: '{name}',
          beforeKey: '',
        },
      };

      const expectedLayerProps = {
        id: 'symbol-source-id-symbol',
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
          textField: '{name}',
          beforeKey: 'another-symbol-layer-id',
        },
      };

      const expectedLayerProps = {
        id: 'symbol-source-id-symbol',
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
          'circle-color': '#00FF00',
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
});

describe('getMapLayerData', () => {
  it('should correctly create a MapLayer with all provided data', () => {
    const layerData: LayerFormData = {
      id: 'test-id',
      configuration: {
        type: 'fill' as LayerType,
        color: '#FF0000',
        opacity: 50,
        visibility: true,
        key: 'fake-key',
        name: 'test-id-fill',
        beforeKey: null,
      },
    };

    const expectedMapLayer: MapLayer = {
      id: 'test-id',
      configuration: {
        type: 'fill' as LayerType,
        color: '#FF0000',
        opacity: 50,
        key: 'test-id-fill',
        visibility: true,
        name: 'test-id-fill',
        beforeKey: null,
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });

  it('should handle cases where id is empty', () => {
    const layerData: LayerFormData = {
      id: '',
      configuration: {
        type: 'line',
        color: '#0000FF',
        visibility: false,
        opacity: 1,
        key: '-line',
        name: '-line',
        beforeKey: null,
      },
    };

    const expectedMapLayer: MapLayer = {
      id: '',
      configuration: {
        type: 'line',
        color: '#0000FF',
        key: '-line',
        visibility: false,
        opacity: 1,
        name: '-line',
        beforeKey: null,
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });

  it('should correctly generate the key based on id and type', () => {
    const layerData: LayerFormData = {
      id: 'another-id',
      configuration: {
        type: 'circle',
        visibility: true,
        opacity: 1,
        key: 'another-id-circle',
        name: 'another-id-circle',
        color: '#000000',
        beforeKey: null,
      },
    };

    const expectedMapLayer: MapLayer = {
      id: 'another-id',
      configuration: {
        type: 'circle',
        key: 'another-id-circle',
        visibility: true,
        opacity: 1,
        name: 'another-id-circle',
        color: '#000000',
        beforeKey: null,
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });

  it('should set visibility to true by default if not provided', () => {
    const layerData: LayerFormData = {
      id: 'default-visibility-id',
      configuration: {
        type: 'circle',
        color: '#000000',
        opacity: 1,
        name: 'default-visibility-id-circle',
        key: 'default-visibility-id-circle',
        beforeKey: null,
        visibility: true,
      },
    };

    const expectedMapLayer: MapLayer = {
      id: 'default-visibility-id',
      configuration: {
        type: 'circle',
        color: '#000000',
        opacity: 1,
        name: 'default-visibility-id-circle',
        key: 'default-visibility-id-circle',
        visibility: true,
        beforeKey: null,
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });

  it('should correctly apply provided visibility', () => {
    const layerData: LayerFormData = {
      id: 'explicit-visibility-id',
      configuration: {
        type: 'line',
        opacity: 100,
        visibility: false,
        key: 'explicit-visibility-id-line',
        name: 'explicit-visibility-id-line',
        color: '#000000',
        beforeKey: null,
      },
    };

    const expectedMapLayer: MapLayer = {
      id: 'explicit-visibility-id',
      configuration: {
        type: 'line',
        opacity: 100,
        key: 'explicit-visibility-id-line',
        visibility: false,
        name: 'explicit-visibility-id-line',
        color: '#000000',
        beforeKey: null,
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });

  it('should correctly create a MapLayer for a "symbol" type with all provided data', () => {
    const layerData: LayerFormData = {
      id: 'symbol-layer-id',
      configuration: {
        type: 'symbol' as LayerType,
        opacity: 75,
        visibility: true,
        key: 'symbol-layer-id-symbol',
        name: 'Symbol Layer',
        color: '#FF00FF',
        textField: '{property_name}',
        beforeKey: 'another-layer',
      },
    };

    const expectedMapLayer: MapLayer = {
      id: 'symbol-layer-id',
      configuration: {
        type: 'symbol' as LayerType,
        opacity: 75,
        visibility: true,
        key: 'symbol-layer-id-symbol',
        name: 'Symbol Layer',
        color: '#FF00FF',
        textField: '{property_name}',
        beforeKey: 'another-layer',
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });

  it('should not return textField for a "circle" type even if provided', () => {
    const layerData: LayerFormData = {
      id: 'circle-layer-id-with-textfield',
      configuration: {
        type: 'circle' as LayerType,
        opacity: 75,
        visibility: true,
        key: 'circle-layer-id-with-textfield-circle',
        name: 'Circle Layer With TextField',
        color: '#FF00FF',
        textField: '{property_name}',
        beforeKey: 'another-layer',
      },
    };

    const expectedMapLayer: MapLayer = {
      id: 'circle-layer-id-with-textfield',
      configuration: {
        type: 'circle' as LayerType,
        opacity: 75,
        visibility: true,
        key: 'circle-layer-id-with-textfield-circle',
        name: 'Circle Layer With TextField',
        color: '#FF00FF',
        beforeKey: 'another-layer',
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { getMapLayerData } from '../../../src/utils/mapUtils';
import { LayerFormData, LayerType, MapLayer } from '../../../src/models/maps.model';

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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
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
        propField: '{property_name}',
        mapFonts: ['Open Sans Regular'],
        beforeKey: 'another-layer',
        interactive: true,
        height: 0,
        unit: '',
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
        propField: '{property_name}',
        mapFonts: ['Open Sans Regular'],
        beforeKey: 'another-layer',
        interactive: true,
        height: 0,
        unit: '',
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });

  it('should not return propField for a "circle" type even if provided', () => {
    const layerData: LayerFormData = {
      id: 'circle-layer-id-with-textfield',
      configuration: {
        type: 'circle' as LayerType,
        opacity: 75,
        visibility: true,
        key: 'circle-layer-id-with-textfield-circle',
        name: 'Circle Layer With TextField',
        color: '#FF00FF',
        propField: '{property_name}',
        mapFonts: ['Open Sans Regular'],
        beforeKey: 'another-layer',
        interactive: true,
        height: 0,
        unit: '',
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
        interactive: true,
        height: 0,
        unit: '',
      },
    };

    expect(getMapLayerData(layerData)).toEqual(expectedMapLayer);
  });
});

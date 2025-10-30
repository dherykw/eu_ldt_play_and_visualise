// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { act, render, screen } from '@testing-library/react';
import MapCompareOne from '../../../../../src/components/Maps/Compare/MapCompareOne';
import MapToolbarSideBySide from '../../../../../src/components/Maps/Compare/MapToolbarSideBySide';
import { LayerConfig } from '../../../../../src/components/Maps/maps.interfaces';
import { mapLayerConfigToLayerProps } from '../../../../../src/utils/mapUtils';

jest.mock('../../../../../src/components/Maps/Compare/MapToolbarSideBySide');
jest.mock('../../../../../src/utils/mapUtils');

const MockedMapToolbar = MapToolbarSideBySide as jest.Mock;
const mockedMapLayerConfigToLayerProps = mapLayerConfigToLayerProps as jest.Mock;
const MockMapViewComponent = jest.fn(() => <div data-testid="map-view" />);

const initialLayers: LayerConfig[] = [
  { id: 'layer1', configuration: { type: 'line' }, rhfId: 'a' },
];
const newLayers: LayerConfig[] = [{ id: 'layer2', configuration: { type: 'fill' }, rhfId: 'b' }];

const defaultProps = {
  MapViewComponent: MockMapViewComponent,
  sources: [{ id: 'source1', type: 'geojson' as const, data: {} }],
  layers: initialLayers,
  interactiveLayers: ['layer1'],
  initialViewState: {
    bearing: 0,
    pitch: 0,
    zoom: 3,
  },
  style: { width: '100%', height: '500px' },
  onMapError: jest.fn(),
  isLoadingMapData: false,
  is3DEnabled: true,
  combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
};

describe('MapCompareOne', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedMapLayerConfigToLayerProps.mockImplementation((layer) => ({
      id: layer.id,
      ...layer.configuration,
    }));
  });

  it('should render the toolbar and the map view component', () => {
    render(
      <MapCompareOne
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={defaultProps.layers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
      />,
    );
    expect(screen.getByTestId('map-compare-one')).toBeInTheDocument();
    expect(MockedMapToolbar).toHaveBeenCalled();
    expect(MockMapViewComponent).toHaveBeenCalled();
  });

  it('should pass initial props correctly to child components', () => {
    render(
      <MapCompareOne
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={defaultProps.layers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
      />,
    );

    expect(MockedMapToolbar).toHaveBeenCalledWith(
      expect.objectContaining({
        layers: defaultProps.layers,
      }),
      undefined,
    );

    const transformedLayers = defaultProps.layers.map(mockedMapLayerConfigToLayerProps);
    expect(MockMapViewComponent).toHaveBeenCalledWith(
      expect.objectContaining({
        sources: defaultProps.sources,
        layers: transformedLayers,
        interactiveLayers: defaultProps.interactiveLayers,
        initialViewState: defaultProps.initialViewState,
        style: { ...defaultProps.style, height: 'calc(100% - 15px)' },
        isLoadingMapData: defaultProps.isLoadingMapData,
        maxPitch: 0,
        combineBoundary: defaultProps.combineBoundary,
      }),
      undefined,
    );
  });

  it('should update layers in MapViewComponent when MapToolbarSideBySide calls setLayers', () => {
    render(
      <MapCompareOne
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={defaultProps.layers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
      />,
    );

    const { setLayers } = MockedMapToolbar.mock.calls[0][0];
    act(() => {
      setLayers(newLayers);
    });

    const transformedLayers = newLayers.map(mockedMapLayerConfigToLayerProps);
    expect(MockMapViewComponent).toHaveBeenCalledWith(
      expect.objectContaining({
        layers: transformedLayers,
      }),
      undefined,
    );
  });

  it('should update its internal state when the incoming layers prop changes', () => {
    const { rerender } = render(
      <MapCompareOne
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={initialLayers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
      />,
    );

    const initialTransformedLayers = initialLayers.map(mockedMapLayerConfigToLayerProps);
    expect(MockMapViewComponent).toHaveBeenCalledWith(
      expect.objectContaining({ layers: initialTransformedLayers }),
      undefined,
    );

    rerender(
      <MapCompareOne
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={newLayers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
      />,
    );

    const newTransformedLayers = newLayers.map(mockedMapLayerConfigToLayerProps);
    expect(MockMapViewComponent).toHaveBeenCalledWith(
      expect.objectContaining({ layers: newTransformedLayers }),
      undefined,
    );
  });

  it('should pass optional props to MapViewComponent when provided', () => {
    const optionalProps = {
      mapStyleData: { version: 8 as const, sources: {}, layers: [] },
      onFeatureClick: jest.fn(),
    };

    render(
      <MapCompareOne
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        // @ts-expect-error Testing undefined case
        layers={undefined}
        // @ts-expect-error Testing undefined case
        interactiveLayers={undefined}
        initialViewState={defaultProps.initialViewState}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        mapStyleData={optionalProps.mapStyleData}
        onFeatureClick={optionalProps.onFeatureClick}
      />,
    );

    expect(MockMapViewComponent).toHaveBeenCalledWith(
      expect.objectContaining({
        mapStyleData: optionalProps.mapStyleData,
        onFeatureClick: optionalProps.onFeatureClick,
      }),
      undefined,
    );
  });

  it('should pass undefined for optional props to MapViewComponent when not provided', () => {
    render(
      <MapCompareOne
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={defaultProps.layers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
      />,
    );

    expect(MockMapViewComponent).toHaveBeenCalledWith(
      expect.objectContaining({
        mapStyleData: undefined,
        onFeatureClick: undefined,
      }),
      undefined,
    );
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import MapCompareOne from '../../../../../src/components/Maps/Compare/MapCompareOne';
import MapToolbarSideBySide from '../../../../../src/components/Maps/Compare/MapToolbarSideBySide';
import { LayerConfig } from '../../../../../src/components/Maps/maps.interfaces';
import { mapLayerConfigToLayerProps } from '../../../../../src/utils/mapUtils';

jest.mock('../../../../../src/components/Maps/Compare/MapToolbarSideBySide');
jest.mock('../../../../../src/components/Maps/MapView', () => ({
  __esModule: true,
  default: () => <div data-testid="map-view-mock" />,
}));
jest.mock('../../../../../src/utils/mapUtils', () => ({
  mapLayerConfigToLayerProps: jest.fn(),
  computeTopToBottomOrder: jest.fn((layers: Array<{ id: string }>) => layers.map((l) => l.id)),
}));

const MockedMapToolbar = MapToolbarSideBySide as jest.Mock;
const mockedMapLayerConfigToLayerProps = mapLayerConfigToLayerProps as jest.Mock;

const initialLayers: LayerConfig[] = [
  { id: 'layer1', configuration: { type: 'line' }, rhfId: 'a' },
];

const defaultProps = {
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
  });

  it('should pass initial props correctly to child components', () => {
    render(
      <MapCompareOne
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
  });
});

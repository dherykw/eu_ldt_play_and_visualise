// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MapRef } from 'react-map-gl/maplibre';
import MapController from '../../../../../src/components/Maps/MapController';
import { MAP_MODES } from '../../../../../src/config/config.const';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import MapsFormVisualization from '../../../../../src/pages/Maps/MapsForms/MapsFormVisualization';

jest.mock('../../../../../src/components/Maps/MapController', () => {
  const MockMapController = jest.fn(({ children }) => (
    <div data-testid="mock-map-controller">{children}</div>
  ));
  return MockMapController;
});

jest.mock('../../../../../src/components/Maps/MapView', () => {
  const MockMapView = jest.fn(() => <div data-testid="mock-map-view" />);
  return MockMapView;
});

const mockApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

const renderComponent = (props?: Partial<React.ComponentProps<typeof MapsFormVisualization>>) => {
  const defaultProps = {
    id: 'test-map-id',
    mapStyle: 'https://example.com/styles/streets-v11',
    mapRef: React.createRef<MapRef | null>(),
    layers: [],
    onMapControllerErrors: jest.fn(),
    onMapStyleData: jest.fn(),
    combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
    currentMapMode: MAP_MODES.TWO_D_VIEW,
    on3DStatusChange: jest.fn(),
    onFirstPersonViewStatusChange: jest.fn(),
  };
  const mergedProps = { ...defaultProps, ...props };

  return render(
    <ApiServiceContext.Provider value={mockApiService}>
      <MapsFormVisualization
        id={mergedProps.id}
        mapStyle={mergedProps.mapStyle}
        mapRef={mergedProps.mapRef}
        layers={mergedProps.layers}
        onMapControllerErrors={mergedProps.onMapControllerErrors}
        onMapStyleData={mergedProps.onMapStyleData}
        combineBoundary={mergedProps.combineBoundary}
        currentMapMode={mergedProps.currentMapMode}
        on3DStatusChange={mergedProps.on3DStatusChange}
        onFirstPersonViewStatusChange={mergedProps.onFirstPersonViewStatusChange}
      />
    </ApiServiceContext.Provider>,
  );
};

describe('MapsFormVisualization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders without crashing and displays MapController', () => {
    renderComponent();
    expect(screen.getByTestId('mock-map-controller')).toBeInTheDocument();
  });

  it('passes correct props to MapController', () => {
    const mockMapRef = React.createRef<MapRef | null>();
    const mockOnMapCaptured = jest.fn();
    const testProps = {
      id: 'another-test-id',
      mapStyle: 'https://example.com/styles/satellite-v9',
      mapRef: mockMapRef,
      shouldCapture: true,
      onMapCaptured: mockOnMapCaptured,
      layers: [],
      onErrors: jest.fn(),
      combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
      currentMapMode: MAP_MODES.TWO_D_VIEW,
    };

    renderComponent(testProps);

    expect(MapController).toHaveBeenCalledWith(
      expect.objectContaining({
        id: testProps.id,
        mapStyle: testProps.mapStyle,
        apiService: mockApiService,
        initialViewState: {
          zoom: 3,
          pitch: 0,
          bearing: 0,
        },
        style: { width: '100%', height: '100%' },
        layers: testProps.layers,
        mapRef: testProps.mapRef,
        onErrors: expect.any(Function),
        onMapStyleData: expect.any(Function),
        on3DStatusChange: expect.any(Function),
        combineBoundary: testProps.combineBoundary,
        currentMapMode: testProps.currentMapMode,
        onFeatureClick: undefined,
        onApplyCompareResult: undefined,
      }),
      undefined,
    );
  });

  it('renders correctly when id is undefined and passes undefined id to MapController', () => {
    renderComponent({ id: undefined });
    expect(MapController).toHaveBeenCalledWith(
      expect.objectContaining({
        id: undefined,
        apiService: mockApiService,
        initialViewState: {
          zoom: 3,
          pitch: 0,
          bearing: 0,
        },
        mapStyle: 'https://example.com/styles/streets-v11',
        style: { width: '100%', height: '100%' },
        layers: [],
        mapRef: expect.any(Object),
        onMapStyleData: expect.any(Function),
        onErrors: expect.any(Function),
        on3DStatusChange: expect.any(Function),
        combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
        currentMapMode: MAP_MODES.TWO_D_VIEW,
        onFeatureClick: undefined,
        onApplyCompareResult: undefined,
      }),
      undefined,
    );
  });

  it('passes the hardcoded initialViewState, style, maxPitch, and MapViewComponent to MapController', () => {
    renderComponent();
    expect(MapController).toHaveBeenCalledWith(
      expect.objectContaining({
        initialViewState: {
          zoom: 3,
          pitch: 0,
          bearing: 0,
        },
        style: { width: '100%', height: '100%' },
        layers: [],
        apiService: mockApiService,
        mapRef: expect.any(Object),
        on3DStatusChange: expect.any(Function),
        combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
        currentMapMode: MAP_MODES.TWO_D_VIEW,
        id: 'test-map-id',
        mapStyle: 'https://example.com/styles/streets-v11',
        onErrors: expect.any(Function),
        onMapStyleData: expect.any(Function),
        onFeatureClick: undefined,
        onApplyCompareResult: undefined,
      }),
      undefined,
    );
  });

  it('passes onBatchData callback to MapController when provided', () => {
    const mockOnBatchData = jest.fn();
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <MapsFormVisualization
          id="test-map-id"
          mapStyle="https://example.com/styles/streets-v11"
          mapRef={React.createRef<MapRef | null>()}
          layers={[]}
          onMapControllerErrors={jest.fn()}
          onBatchData={mockOnBatchData}
          onMapStyleData={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
        />
      </ApiServiceContext.Provider>,
    );
    expect(MapController).toHaveBeenCalledWith(
      expect.objectContaining({
        onBatchData: mockOnBatchData,
      }),
      undefined,
    );
  });
});

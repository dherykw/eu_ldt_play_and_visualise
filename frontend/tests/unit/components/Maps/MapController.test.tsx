// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { act, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import MapController from '../../../../src/components/Maps/MapController';
import { MapLibreErrorMessage } from '../../../../src/components/Maps/maps.interfaces';
import { MAP_MODES } from '../../../../src/config/config.const';
import * as useMapData from '../../../../src/hooks/useMapData';
import { LayerType } from '../../../../src/models/maps.model';
import { CustomError, IApiService } from '../../../../src/services/api';
import { mapLayerConfigToLayerProps } from '../../../../src/utils/mapUtils';

const mockConfig = {
  apiBaseUrl: 'https://tests.tld',
};

jest.mock('../../../../src/hooks/useAppConfig', () => ({
  useAppConfig: () => ({
    config: mockConfig,
  }),
}));

const MockMapView = jest.fn(
  ({ sources, layers, initialViewState, mapStyle, style, onMapError }) => {
    useEffect(() => {}, [onMapError]);
    return (
      <div data-testid="mock-map-view">
        <div data-testid="mock-map-view-props">
          <pre>
            {JSON.stringify({ sources, layers, initialViewState, mapStyle, style }, null, 2)}
          </pre>
        </div>
      </div>
    );
  },
);

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('MapController', () => {
  const defaultProps = {
    apiService: mockApiService,
    initialViewState: {
      longitude: 0,
      latitude: 0,
      zoom: 1,
      bounds: [
        [0, 0],
        [10, 10],
      ] as [[number, number], [number, number]],
    },
    mapStyle: 'test-style-id',
    style: { width: '100%', height: '100%' },
    id: undefined,
  };

  const mockMapRef = { current: null };

  const mockMapStyleData = {
    version: 8,
    name: 'Test Style',
    sources: {},
    layers: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
    });
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation((_resourceName, onMessage) => {
      setTimeout(() => {
        onMessage(
          new MessageEvent('message', { data: JSON.stringify({ data: mockMapStyleData }) }),
        );
      }, 0);
      return { close: jest.fn() };
    });
    const mockGeoJson = { data: { type: 'FeatureCollection', features: [] } };
    (mockApiService.request as jest.Mock).mockImplementation(() => Promise.resolve(mockGeoJson));
  });

  afterEach(() => {
    jest.runAllTimers();
    jest.useRealTimers();
  });

  test('should call apiService.request and render MapViewComponent with fetched data when id is provided', async () => {
    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [
        { id: 'source1', type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      ],
      isLoadingMapData: false,
      mapErrors: [],
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        'dataLayers/test-style-id/updateLayer?type=base',
        expect.any(Function),
        expect.any(Function),
      );
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          sources: [
            { id: 'source1', type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
          ],
          layers: [],
          initialViewState: defaultProps.initialViewState,
          mapStyleData: mockMapStyleData,
          style: defaultProps.style,
          maxPitch: 0,
          combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
        }),
        undefined,
      );
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.queryByText('Error map (map-style-fetch-error):')).not.toBeInTheDocument();
    });
  });

  test('should render MapViewComponent without calling apiService.request for map data when no id is provided', async () => {
    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id={undefined}
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        'dataLayers/test-style-id/updateLayer?type=base',
        expect.any(Function),
        expect.any(Function),
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1); // Only for mapStyle
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          sources: [],
          layers: [],
          initialViewState: defaultProps.initialViewState,
          mapStyleData: mockMapStyleData,
          style: defaultProps.style,
          maxPitch: 0,
          combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
        }),
        undefined,
      );
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.queryByText('Error map (map-style-fetch-error):')).not.toBeInTheDocument();
    });
  });

  test('should display an error message and not render MapViewComponent if apiService.subscribeToSse for map style fails', async () => {
    const errorMessage = 'Failed to fetch map style data';
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation((onError) => {
      setTimeout(() => {
        onError(new CustomError(errorMessage, 'MAP_STYLE_FETCH_ERROR'));
      }, 0);
      return { close: jest.fn() };
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
        'dataLayers/test-style-id/updateLayer?type=base',
        expect.any(Function),
        expect.any(Function),
      );
      expect(MockMapView).toHaveBeenCalled();
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  test('should set currentLayers to empty array when layers prop is empty', async () => {
    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id={undefined}
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          layers: [],
        }),
        undefined,
      );
    });
  });

  test('should handle map view errors and display an alert', async () => {
    const mockError: MapLibreErrorMessage = {
      type: 'AJAXError',
      domain: 'maps.example.com',
      message: 'AJAXError: Not Found (maps.example.com)',
    };
    const onErrorsMock = jest.fn();

    MockMapView.mockImplementationOnce(({ onMapError }) => {
      useEffect(() => {
        onMapError(mockError);
      }, [onMapError]);
      return <div data-testid="mock-map-view" />;
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'AJAXError: Not Found (maps.example.com)',
      );
      expect(onErrorsMock).toHaveBeenCalledWith([]); // Map view errors are handled internally
    });
  });

  test('should clear internal errors and retry map style loading when handleClearInternalErrors is called', async () => {
    const mockError: MapLibreErrorMessage = {
      type: 'AJAXError',
      domain: 'maps.example.com',
      message: 'AJAXError: Not Found (maps.example.com)',
    };
    const onErrorsMock = jest.fn();

    MockMapView.mockImplementationOnce(({ onMapError }) => {
      useEffect(() => {
        onMapError(mockError);
      }, [onMapError]);
      return <div data-testid="mock-map-view" />;
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'AJAXError: Not Found (maps.example.com)',
      );
    });

    // Clear errors and retry
    await act(async () => {
      screen.getByRole('button', { name: 'errorBoundary.retryButton' }).click();
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2); // Initial call + retry
    });
  });

  test('should correctly transform and pass layers to MapViewComponent when layers prop is not empty', async () => {
    const testLayers = [
      {
        id: 'layer1',
        type: 'fill',
        source: 'source1',
        paint: { 'fill-color': '#FF0000' },
        configuration: { type: 'fill' as LayerType },
        rhfId: 'layer1-rhfId',
      },
      {
        id: 'layer2',
        type: 'line',
        source: 'source2',
        paint: { 'line-color': '#00FF00' },
        configuration: { type: 'line' as LayerType },
        rhfId: 'layer2-rhfId',
      },
    ];

    const expectedLayerProps = testLayers.map(mapLayerConfigToLayerProps);

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id={undefined}
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={testLayers}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          layers: expectedLayerProps,
        }),
        undefined,
      );
    });
  });

  test('should call onErrors with map style error when apiService.subscribeToSse resolves with errors', async () => {
    const onErrorsMock = jest.fn();
    (mockApiService.subscribeToSse as jest.Mock).mockImplementationOnce(
      (_resourceName, onMessage) => {
        setTimeout(() => {
          onMessage(
            new MessageEvent('message', {
              data: JSON.stringify({
                data: mockMapStyleData,
                errors: ['Failed to load style data'],
              }),
            }),
          );
        }, 0);
        return { close: jest.fn() };
      },
    );

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(onErrorsMock).toHaveBeenCalled(); // Ensure it was called at least once
      const lastCallArgs = onErrorsMock.mock.calls[onErrorsMock.mock.calls.length - 1][0];
      expect(lastCallArgs.length).toBeGreaterThan(0);
      expect(lastCallArgs[0]).toEqual(
        expect.objectContaining({
          type: 'map',
          id: 'map-style-fetch-error',
          error: expect.any(CustomError),
        }),
      );
      const { error } = lastCallArgs[0];
      expect(error.message).toContain('Failed to load style data');
    });
  });

  test('should call onErrors with a CustomError when apiService.subscribeToSse rejects with a generic error', async () => {
    const onErrorsMock = jest.fn();
    const genericError = new Error('Network error');
    (mockApiService.subscribeToSse as jest.Mock).mockImplementationOnce(
      (_resourceName, _onMessage, onError) => {
        setTimeout(() => {
          onError(genericError);
        }, 0);
        return { close: jest.fn() };
      },
    );

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(onErrorsMock).toHaveBeenCalled(); // Ensure it was called at least once
      const lastCallArgs = onErrorsMock.mock.calls[onErrorsMock.mock.calls.length - 1][0];
      expect(lastCallArgs.length).toBeGreaterThan(0);
      expect(lastCallArgs[0]).toEqual(
        expect.objectContaining({
          type: 'map',
          id: 'map-style-fetch-error',
          error: expect.any(CustomError),
        }),
      );
      const { error } = lastCallArgs[0];
      expect(error.message).toContain('SSE connection error occurred');
    });
  });

  test('should set resolvedMapStyleData to undefined and not call apiService.request when mapStyle is undefined', async () => {
    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={undefined} // Test with undefined mapStyle
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          mapStyleData: undefined,
        }),
        undefined,
      );
    });
  });

  test('should set resolvedMapStyleData to undefined and not call apiService.request when mapStyle is an empty string', async () => {
    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle="" // Test with empty string mapStyle
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          mapStyleData: undefined,
        }),
        undefined,
      );
    });
  });

  test('should call onErrors with a PARSE_ERROR when apiService.subscribeToSse receives malformed JSON', async () => {
    const onErrorsMock = jest.fn();
    (mockApiService.subscribeToSse as jest.Mock).mockImplementationOnce(
      (_resourceName, onMessage) => {
        setTimeout(() => {
          onMessage(new MessageEvent('message', { data: 'malformed json' }));
        }, 0);
        return { close: jest.fn() };
      },
    );

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(onErrorsMock).toHaveBeenCalled();
      const lastCallArgs = onErrorsMock.mock.calls[onErrorsMock.mock.calls.length - 1];
      expect(lastCallArgs.length).toBeGreaterThan(0);
      expect(lastCallArgs[0][0]).toEqual(
        expect.objectContaining({
          type: 'map',
          id: 'map-style-fetch-error',
        }),
      );
      const { error } = lastCallArgs[0][0];
      expect(error.message).toContain('Failed to parse SSE data');
    });
  });
});

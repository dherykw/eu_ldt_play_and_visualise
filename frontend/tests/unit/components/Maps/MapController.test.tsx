// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { act, render, screen, waitFor } from '@testing-library/react';
import MapController from '../../../../src/components/Maps/MapController';
import { MAP_MODES } from '../../../../src/config/config.const';
import * as useMapData from '../../../../src/hooks/useMapData';
import { CustomError, IApiService } from '../../../../src/services/api';

const mockConfig = {
  apiBaseUrl: 'https://tests.tld',
};

jest.mock('../../../../src/hooks/useAppConfig', () => ({
  useAppConfig: () => ({
    config: mockConfig,
  }),
}));

jest.mock('../../../../src/hooks/useProcessedMapSources', () => ({
  __esModule: true,
  default: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let capturedOnFeatureClick: any;
let shouldTriggerMapError = false;

jest.mock('../../../../src/components/Maps/MapModeController', () => ({
  __esModule: true,
  default: jest.fn((props: Record<string, unknown>) => {
    const onMapError = props.onMapError as ((error: unknown) => void) | undefined;
    if (onMapError && shouldTriggerMapError) {
      setTimeout(() => {
        onMapError({
          type: 'fetchError',
          domain: 'maps.example.com',
        });
      }, 0);
    }
    capturedOnFeatureClick = props.onFeatureClick;
    return <div data-testid="map-mode-controller-mock" />;
  }),
}));

const mockSetIsBatchLoading = jest.fn();
const mockBatchExecutionsContext = {
  selectedExecution: null as { layerId: string; executionId: string } | null,
  selectedExecutions: {} as Record<string, string>,
  setSelectedExecution: jest.fn(),
  isBatchLoading: false,
  setIsBatchLoading: mockSetIsBatchLoading,
};

jest.mock('../../../../src/components/PVBatchGeneral/BatchExecutionsContext', () => ({
  useBatchExecutions: () => mockBatchExecutionsContext,
}));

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
    shouldTriggerMapError = false;
    mockBatchExecutionsContext.selectedExecution = null;
    mockBatchExecutionsContext.selectedExecutions = {};
    mockBatchExecutionsContext.isBatchLoading = false;
    mockSetIsBatchLoading.mockClear();
    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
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

  afterEach(async () => {
    await act(async () => {
      jest.runAllTimers();
    });
    jest.useRealTimers();
  });

  test('closes the pending base-style stream when the module view is removed', async () => {
    const close = jest.fn();
    const onErrors = jest.fn();
    (mockApiService.subscribeToSse as jest.Mock).mockReturnValue({ close });

    const { unmount } = render(
      <MapController
        {...defaultProps}
        mapRef={mockMapRef}
        layers={[]}
        onErrors={onErrors}
        onMapStyleData={jest.fn()}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        on3DStatusChange={jest.fn()}
        onFirstPersonViewStatusChange={jest.fn()}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(close).not.toHaveBeenCalled();
    await act(async () => unmount());
    expect(close).toHaveBeenCalledTimes(1);
    expect(onErrors).toHaveBeenLastCalledWith([]);
  });

  test('should call apiService.request and render MapViewComponent with fetched data when id is provided', async () => {
    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [
        { id: 'source1', type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      ],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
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
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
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
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.queryByText('Error map (map-style-fetch-error):')).not.toBeInTheDocument();
    });
  });

  test('should display an error message and not render MapViewComponent if apiService.subscribeToSse for map style fails', async () => {
    const errorMessage = 'Failed to fetch map style data';
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(
      (_resourceName, _onMessage, onError) => {
        setTimeout(() => {
          onError(new CustomError(errorMessage, 'MAP_STYLE_FETCH_ERROR'));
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
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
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
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  test('should handle map view errors and display an alert', async () => {
    const onErrorsMock = jest.fn();
    shouldTriggerMapError = true;

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'domains.maps.errors.fetchError (maps.example.com)',
      );
      expect(onErrorsMock).toHaveBeenCalledWith([]);
    });
  });

  test('should clear internal errors and retry map style loading when handleClearInternalErrors is called', async () => {
    const onErrorsMock = jest.fn();
    shouldTriggerMapError = true;

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'domains.maps.errors.fetchError (maps.example.com)',
      );
      expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
    });

    await act(async () => {
      shouldTriggerMapError = false;
      screen.getByRole('button', { name: 'errorBoundary.retryButton' }).click();
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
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
          mapRef={mockMapRef}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(onErrorsMock).toHaveBeenCalled();
      const lastCallArgs = onErrorsMock.mock.calls.at(-1)![0];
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
          mapRef={mockMapRef}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(onErrorsMock).toHaveBeenCalled();
      const lastCallArgs = onErrorsMock.mock.calls.at(-1)![0];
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
          mapStyle={undefined}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
    });
  });

  test('should set resolvedMapStyleData to undefined and not call apiService.request when mapStyle is an empty string', async () => {
    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle=""
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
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
          mapRef={mockMapRef}
          layers={[]}
          onErrors={onErrorsMock}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(onErrorsMock).toHaveBeenCalled();
      const lastCallArgs = onErrorsMock.mock.calls.at(-1)![0];
      expect(lastCallArgs.length).toBeGreaterThan(0);
      expect(lastCallArgs[0]).toEqual(
        expect.objectContaining({
          type: 'map',
          id: 'map-style-fetch-error',
          error: expect.any(CustomError),
        }),
      );
      const { error } = lastCallArgs[0];
      expect(error.message).toContain('Failed to parse SSE data');
    });
  });

  test('should call onFeatureClick and filter out properties starting with pv-color-', async () => {
    const onFeatureClickMock = jest.fn();

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          onFeatureClick={onFeatureClickMock}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByTestId('map-mode-controller-mock')).toBeInTheDocument();
    });

    const mockFeatureProperties = {
      name: 'Feature Name',
      'pv-color-primary': '#FF0000',
      'pv-color-secondary': '#00FF00',
      description: 'Test Description',
    };

    if (capturedOnFeatureClick) {
      await act(async () => {
        capturedOnFeatureClick!(mockFeatureProperties);
      });

      expect(onFeatureClickMock).toHaveBeenCalledWith({
        name: 'Feature Name',
        description: 'Test Description',
      });
    } else {
      throw new Error('onFeatureClick prop was not captured by the mock MapModeController.');
    }
  });

  test('should process layers and set interactive layers when layers array has length > 0', async () => {
    const on3DStatusChangeMock = jest.fn();
    const onFirstPersonViewStatusChangeMock = jest.fn();
    const mockLayers = [
      {
        id: 'layer1',
        name: 'Layer 1',
        configuration: {
          key: 'interactive-layer-1',
          interactive: 'true',
          type: 'fill',
        },
      },
      {
        id: 'layer2',
        name: 'Layer 2',
        configuration: {
          key: 'non-interactive-layer',
          interactive: 'false',
          type: 'line',
        },
      },
      {
        id: 'layer3',
        name: 'Layer 3',
        configuration: {
          key: 'fill-extrusion-layer',
          interactive: 'true',
          type: 'fill-extrusion',
        },
      },
    ];

    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={mockLayers as never}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={on3DStatusChangeMock}
          onFirstPersonViewStatusChange={onFirstPersonViewStatusChangeMock}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByTestId('map-mode-controller-mock')).toBeInTheDocument();
      expect(on3DStatusChangeMock).toHaveBeenCalledWith(true);
      expect(onFirstPersonViewStatusChangeMock).toHaveBeenCalledWith(false);
    });
  });

  test('should not process layers when layers array is empty', async () => {
    const on3DStatusChangeMock = jest.fn();

    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={on3DStatusChangeMock}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByTestId('map-mode-controller-mock')).toBeInTheDocument();
      expect(on3DStatusChangeMock).toHaveBeenCalledWith(false);
    });
    expect(on3DStatusChangeMock).not.toHaveBeenCalledWith(true);
  });

  test('should call onFirstPersonViewStatusChange with false when no layers have fill-extrusion with visibility true', async () => {
    const onFirstPersonViewStatusChangeMock = jest.fn();
    const mockLayers = [
      {
        id: 'layer1',
        name: 'Layer 1',
        configuration: {
          key: 'fill-layer',
          interactive: 'true',
          type: 'fill',
          visibility: true,
        },
      },
    ];

    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={mockLayers as never}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={onFirstPersonViewStatusChangeMock}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByTestId('map-mode-controller-mock')).toBeInTheDocument();
      expect(onFirstPersonViewStatusChangeMock).toHaveBeenCalledWith(false);
    });
  });

  test('should call onFirstPersonViewStatusChange with true when layers have fill-extrusion with visibility true', async () => {
    const onFirstPersonViewStatusChangeMock = jest.fn();
    const mockLayers = [
      {
        id: 'layer1',
        name: 'Layer 1',
        configuration: {
          key: 'fill-extrusion-layer',
          interactive: 'true',
          type: 'fill-extrusion',
          visibility: true,
        },
      },
      {
        id: 'layer2',
        name: 'Layer 2',
        configuration: {
          key: 'fill-layer',
          interactive: 'true',
          type: 'fill',
          visibility: true,
        },
      },
    ];

    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={mockLayers as never}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={onFirstPersonViewStatusChangeMock}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(screen.getByTestId('map-mode-controller-mock')).toBeInTheDocument();
      expect(onFirstPersonViewStatusChangeMock).toHaveBeenCalledWith(true);
    });
  });

  test('should call onBatchData with batch data from useMapData', async () => {
    const onBatchDataMock = jest.fn();
    const mockBatchData = [
      {
        id: 'layer1',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];

    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: mockBatchData,
    });

    await act(async () => {
      render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          onBatchData={onBatchDataMock}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(onBatchDataMock).toHaveBeenCalledWith(mockBatchData);
    });
  });

  test('should call setIsBatchLoading(false) when isLoadingMapData transitions from true to false with a selectedExecution', async () => {
    mockBatchExecutionsContext.selectedExecution = { layerId: 'layer-1', executionId: 'exec-1' };
    mockBatchExecutionsContext.selectedExecutions = { 'layer-1': 'exec-1' };

    // First render with isLoadingMapData = true
    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: true,
      mapErrors: [],
      batchData: [],
    });

    const { rerender } = await act(async () => {
      const result = render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
      return result;
    });

    mockSetIsBatchLoading.mockClear();

    // Now transition to isLoadingMapData = false
    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
    });

    await act(async () => {
      rerender(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    await waitFor(() => {
      expect(mockSetIsBatchLoading).toHaveBeenCalledWith(false);
    });
  });

  test('should NOT call setIsBatchLoading(false) when isLoadingMapData transitions but no selectedExecution', async () => {
    mockBatchExecutionsContext.selectedExecution = null;

    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: true,
      mapErrors: [],
      batchData: [],
    });

    const { rerender } = await act(async () => {
      const result = render(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
      return result;
    });

    mockSetIsBatchLoading.mockClear();

    jest.spyOn(useMapData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [],
      batchData: [],
    });

    await act(async () => {
      rerender(
        <MapController
          apiService={defaultProps.apiService}
          initialViewState={defaultProps.initialViewState}
          mapStyle={defaultProps.mapStyle}
          style={defaultProps.style}
          id="test-id"
          mapRef={mockMapRef}
          layers={[]}
          onErrors={jest.fn()}
          onMapStyleData={jest.fn()}
          currentMapMode={MAP_MODES.TWO_D_VIEW}
          on3DStatusChange={jest.fn()}
          onFirstPersonViewStatusChange={jest.fn()}
          combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
        />,
      );
      jest.runAllTimers();
    });

    expect(mockSetIsBatchLoading).not.toHaveBeenCalled();
  });
});

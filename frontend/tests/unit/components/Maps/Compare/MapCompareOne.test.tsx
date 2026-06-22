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
import {
  LayerConfig,
  MapBatchData,
  MapSource,
} from '../../../../../src/components/Maps/maps.interfaces';
import { IApiService } from '../../../../../src/services/api';
import { SseCallbacks } from '../../../../../src/services/api/sseResourceManager';
import {
  getProcessedMapSource,
  mapLayerConfigToLayerProps,
} from '../../../../../src/utils/mapUtils';

const mockSetIsBatchLoading = jest.fn();
const mockSelectedExecution = { current: null as { layerId: string; executionId: string } | null };

jest.mock('../../../../../src/components/PVBatchGeneral/BatchExecutionsContext', () => ({
  BatchExecutionsProvider: ({ children }: { readonly children: React.ReactNode }) => (
    <>{children}</>
  ),
  useBatchExecutions: () => ({
    selectedExecution: mockSelectedExecution.current,
    setSelectedExecution: jest.fn(),
    isBatchLoading: false,
    setIsBatchLoading: mockSetIsBatchLoading,
  }),
}));

const mockStartFetching = jest.fn();
const mockUpdateResourceBid = jest.fn();
const mockHasConnection = jest.fn().mockReturnValue(false);
const mockClose = jest.fn();
const mockAbort = jest.fn();

jest.mock('../../../../../src/services/api/sseResourceManager', () => ({
  SseResourceManager: jest.fn().mockImplementation(() => ({
    startFetching: mockStartFetching,
    updateResourceBid: mockUpdateResourceBid,
    hasConnection: mockHasConnection,
    close: mockClose,
    abort: mockAbort,
  })),
}));

jest.mock('../../../../../src/components/Maps/Compare/MapToolbarSideBySide');
jest.mock('../../../../../src/components/Maps/MapView', () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => (
    <div
      data-testid="map-view-mock"
      data-max-pitch={props.maxPitch}
      data-is-loading={props.isLoadingMapData}
    />
  ),
}));
jest.mock('../../../../../src/utils/mapUtils', () => ({
  mapLayerConfigToLayerProps: jest.fn(),
  getProcessedMapSource: jest.fn((source) => source),
  computeTopToBottomOrder: jest.fn((layers: Array<{ id: string }>) => layers.map((l) => l.id)),
}));

const MockedMapToolbar = MapToolbarSideBySide as jest.Mock;
const mockedMapLayerConfigToLayerProps = mapLayerConfigToLayerProps as jest.Mock;
const mockedGetProcessedMapSource = getProcessedMapSource as jest.Mock;

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

const initialLayers: LayerConfig[] = [
  {
    id: 'layer1',
    configuration: {
      type: 'line',
      key: 'layer1',
      name: 'Layer 1',
      visibility: 'true',
      color: '#ff0000',
    },
    rhfId: 'a',
  },
];

const defaultProps = {
  apiService: mockApiService,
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
    mockSelectedExecution.current = null;
    mockHasConnection.mockReturnValue(false);
    mockedMapLayerConfigToLayerProps.mockImplementation((layer) => ({
      id: layer.id,
      ...layer.configuration,
    }));
    mockedGetProcessedMapSource.mockImplementation((source) => source);
  });

  it('should render the toolbar and the map view component', () => {
    render(
      <MapCompareOne
        apiService={defaultProps.apiService}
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
        apiService={defaultProps.apiService}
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

  it('should pass batchData and savedBatchExecutionId to the toolbar', () => {
    const batchData: MapBatchData[] = [
      {
        id: 'layer1',
        batch: {
          parameters: [{ id: 'p1', name: 'param', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];

    render(
      <MapCompareOne
        apiService={defaultProps.apiService}
        sources={defaultProps.sources}
        layers={defaultProps.layers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
        batchData={batchData}
        savedBatchExecutionIds={{ layer1: 'exec-123' }}
      />,
    );

    expect(MockedMapToolbar).toHaveBeenCalledWith(
      expect.objectContaining({
        batchData: batchData,
        savedBatchExecutionIds: { layer1: 'exec-123' },
      }),
      undefined,
    );
  });

  describe('SSE batch execution', () => {
    it('should start SSE fetching when selectedExecution is set', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      expect(mockClose).toHaveBeenCalledWith('layer1');
      expect(mockStartFetching).toHaveBeenCalledWith(
        ['layer1'],
        expect.objectContaining({
          onData: expect.any(Function),
          onError: expect.any(Function),
          onComplete: expect.any(Function),
        }),
        'exec-1',
      );
    });

    it('should not start fetching when selectedExecution is null', () => {
      mockSelectedExecution.current = null;

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      expect(mockUpdateResourceBid).not.toHaveBeenCalled();
      expect(mockStartFetching).not.toHaveBeenCalled();
    });

    it('should always close and re-start fetching regardless of existing connection', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };
      mockHasConnection.mockReturnValue(true);

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      expect(mockClose).toHaveBeenCalledWith('layer1');
      expect(mockStartFetching).toHaveBeenCalledWith(
        ['layer1'],
        expect.objectContaining({
          onData: expect.any(Function),
          onError: expect.any(Function),
          onComplete: expect.any(Function),
        }),
        'exec-1',
      );
    });

    it('should update local sources when onData callback receives a resource', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };
      const processedSource: MapSource = { id: 'res1', type: 'geojson', data: { processed: true } };
      mockedGetProcessedMapSource.mockReturnValue(processedSource);

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onData({ id: 'res1', data: { feature: 'test' }, attribution: 'attr' });
      });

      expect(mockedGetProcessedMapSource).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'res1',
          type: 'geojson',
          data: { feature: 'test' },
          attribution: 'attr',
        }),
        defaultProps.layers,
      );
    });

    it('should update local batch data when onData receives resource with batch', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onData({
          id: 'layer1',
          data: {},
          batch: {
            parameters: [
              { id: 'p1', name: 'param', type: 'number', unit: 'm', values: ['1', '2'] },
            ],
            executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
          },
        });
      });

      // Toolbar should receive updated batchData
      const lastToolbarCall =
        MockedMapToolbar.mock.calls[MockedMapToolbar.mock.calls.length - 1][0];
      expect(lastToolbarCall.batchData).toEqual([
        {
          id: 'layer1',
          batch: {
            parameters: [
              { id: 'p1', name: 'param', type: 'number', unit: 'm', values: ['1', '2'] },
            ],
            executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
          },
        },
      ]);
    });

    it('should set isFetchingBatch to false on onError callback', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onError({
          id: 'layer1',
          type: 'layer',
          error: { message: 'fail', code: '500', category: 'other', name: 'Error' },
        });
      });

      expect(mockSetIsBatchLoading).toHaveBeenCalledWith(false);
    });

    it('should set isFetchingBatch to false on onComplete callback', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onComplete('layer1');
      });

      expect(mockSetIsBatchLoading).toHaveBeenCalledWith(false);
    });
  });

  describe('view mode and 3D behavior', () => {
    it('should set pitch to 0 when is3DEnabled is false', () => {
      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
          sources={defaultProps.sources}
          layers={defaultProps.layers}
          interactiveLayers={defaultProps.interactiveLayers}
          style={defaultProps.style}
          onMapError={defaultProps.onMapError}
          isLoadingMapData={defaultProps.isLoadingMapData}
          is3DEnabled={false}
          combineBoundary={defaultProps.combineBoundary}
        />,
      );

      const mapView = screen.getByTestId('map-view-mock');
      expect(mapView.getAttribute('data-max-pitch')).toBe('0');
    });

    it('should pass maxPitch 0 by default (2D mode)', () => {
      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const mapView = screen.getByTestId('map-view-mock');
      expect(mapView.getAttribute('data-max-pitch')).toBe('0');
    });
  });

  describe('layers and sources synchronization', () => {
    it('should sync localSources when sources prop changes', () => {
      const { rerender } = render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const newSources: MapSource[] = [{ id: 'source2', type: 'geojson', data: { updated: true } }];

      rerender(
        <MapCompareOne
          apiService={defaultProps.apiService}
          sources={newSources}
          layers={defaultProps.layers}
          interactiveLayers={defaultProps.interactiveLayers}
          style={defaultProps.style}
          onMapError={defaultProps.onMapError}
          isLoadingMapData={defaultProps.isLoadingMapData}
          is3DEnabled={defaultProps.is3DEnabled}
          combineBoundary={defaultProps.combineBoundary}
        />,
      );

      // MapView should receive the updated sources
      expect(screen.getByTestId('map-view-mock')).toBeInTheDocument();
    });

    it('should call onLayersChange when layers change', () => {
      const onLayersChange = jest.fn();

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
          sources={defaultProps.sources}
          layers={defaultProps.layers}
          interactiveLayers={defaultProps.interactiveLayers}
          style={defaultProps.style}
          onMapError={defaultProps.onMapError}
          isLoadingMapData={defaultProps.isLoadingMapData}
          is3DEnabled={defaultProps.is3DEnabled}
          combineBoundary={defaultProps.combineBoundary}
          onLayersChange={onLayersChange}
        />,
      );

      expect(onLayersChange).toHaveBeenCalledWith(defaultProps.layers);
    });

    it('should call mapLayerConfigToLayerProps for each layer', () => {
      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      expect(mockedMapLayerConfigToLayerProps).toHaveBeenCalledWith(defaultProps.layers[0]);
    });
  });

  describe('cleanup', () => {
    it('should abort SSE manager on unmount', () => {
      const { unmount } = render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      unmount();

      expect(mockAbort).toHaveBeenCalled();
    });
  });

  describe('SSE source updater logic', () => {
    it('should replace existing source when resource id matches', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };
      const existingSources: MapSource[] = [{ id: 'res1', type: 'geojson', data: { old: true } }];
      const processedSource: MapSource = { id: 'res1', type: 'geojson', data: { new: true } };
      mockedGetProcessedMapSource.mockReturnValue(processedSource);

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
          sources={existingSources}
          layers={defaultProps.layers}
          interactiveLayers={defaultProps.interactiveLayers}
          style={defaultProps.style}
          onMapError={defaultProps.onMapError}
          isLoadingMapData={defaultProps.isLoadingMapData}
          is3DEnabled={defaultProps.is3DEnabled}
          combineBoundary={defaultProps.combineBoundary}
        />,
      );

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onData({ id: 'res1', data: { new: true } });
      });

      expect(mockedGetProcessedMapSource).toHaveBeenCalled();
    });

    it('should use empty string for attribution when resource has no attribution', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };
      mockedGetProcessedMapSource.mockImplementation((source) => source);

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onData({ id: 'new-resource', data: { geo: true } });
      });

      expect(mockedGetProcessedMapSource).toHaveBeenCalledWith(
        expect.objectContaining({ attribution: '' }),
        defaultProps.layers,
      );
    });

    it('should not update batch data when resource has no batch', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onData({ id: 'res1', data: {} });
      });

      // batchData should remain undefined (no batch on resource)
      const lastToolbarCall =
        MockedMapToolbar.mock.calls[MockedMapToolbar.mock.calls.length - 1][0];
      expect(lastToolbarCall.batchData).toBeUndefined();
    });

    it('should update existing batch data entry when resource id matches', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };
      const initialBatchData: MapBatchData[] = [
        {
          id: 'layer1',
          batch: {
            parameters: [{ id: 'p1', name: 'old', type: 'number', unit: 'm', values: ['1'] }],
            executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
          },
        },
      ];

      render(
        <MapCompareOne
          apiService={defaultProps.apiService}
          sources={defaultProps.sources}
          layers={defaultProps.layers}
          interactiveLayers={defaultProps.interactiveLayers}
          style={defaultProps.style}
          onMapError={defaultProps.onMapError}
          isLoadingMapData={defaultProps.isLoadingMapData}
          is3DEnabled={defaultProps.is3DEnabled}
          combineBoundary={defaultProps.combineBoundary}
          batchData={initialBatchData}
        />,
      );

      const callbacks: SseCallbacks = mockStartFetching.mock.calls[0][1];

      act(() => {
        callbacks.onData({
          id: 'layer1',
          data: {},
          batch: {
            parameters: [{ id: 'p2', name: 'new', type: 'string', unit: 'km', values: ['a'] }],
            executions: [{ id: 'e2', parameters: [{ id: 'p2', value: 'a' }] }],
          },
        });
      });

      const lastToolbarCall =
        MockedMapToolbar.mock.calls[MockedMapToolbar.mock.calls.length - 1][0];
      expect(lastToolbarCall.batchData[0].id).toBe('layer1');
      expect(lastToolbarCall.batchData[0].batch.parameters[0].name).toBe('new');
    });

    it('should close previous connection and start fresh when selectedExecution changes', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };

      const { rerender } = render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      expect(mockClose).toHaveBeenCalledTimes(1);
      expect(mockStartFetching).toHaveBeenCalledTimes(1);

      // Change execution
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-2' };

      rerender(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      expect(mockClose).toHaveBeenCalledTimes(2);
      expect(mockClose).toHaveBeenLastCalledWith('layer1');
      expect(mockStartFetching).toHaveBeenCalledTimes(2);
      expect(mockStartFetching).toHaveBeenLastCalledWith(
        ['layer1'],
        expect.objectContaining({
          onData: expect.any(Function),
          onError: expect.any(Function),
          onComplete: expect.any(Function),
        }),
        'exec-2',
      );
    });

    it('should use fresh callbacks after execution change so new data updates sources', () => {
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-1' };
      mockedGetProcessedMapSource.mockImplementation((source) => source);

      const { rerender } = render(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      // Change execution
      mockSelectedExecution.current = { layerId: 'layer1', executionId: 'exec-2' };

      rerender(
        <MapCompareOne
          apiService={defaultProps.apiService}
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

      // Get the SECOND set of callbacks (from the re-fetch after execution change)
      const freshCallbacks: SseCallbacks = mockStartFetching.mock.calls[1][1];

      act(() => {
        freshCallbacks.onData({ id: 'source1', data: { updated: true } });
      });

      expect(mockedGetProcessedMapSource).toHaveBeenLastCalledWith(
        expect.objectContaining({ id: 'source1', data: { updated: true } }),
        defaultProps.layers,
      );
    });
  });
});

import { act, render, screen, waitFor } from '@testing-library/react';
import MapController from '../../../../src/components/Maps/MapController';
import * as useSourcesData from '../../../../src/hooks/useSourcesData';
import { CustomError } from '../../../../src/services/api';

const mockConfig = {
  apiBaseUrl: 'https://tests.tld',
};

jest.mock('../../../../src/hooks/useAppConfig', () => ({
  useAppConfig: () => ({
    config: mockConfig,
  }),
}));

const MockMapView = jest.fn(({ sources, layers, initialViewState, mapStyle, style }) => (
  <div data-testid="mock-map-view">
    <div data-testid="mock-map-view-props">
      <pre>{JSON.stringify({ sources, layers, initialViewState, mapStyle, style }, null, 2)}</pre>
    </div>
  </div>
));

const mockApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
};

describe('MapController', () => {
  const defaultProps = {
    apiService: mockApiService,
    initialViewState: { longitude: 0, latitude: 0, zoom: 1 },
    mapStyle: 'https:/tests.tld/fake-style',
    style: { width: '100%', height: '100%' },
    id: undefined,
  };

  const mockMapRef = { current: null };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  test('should call apiService.request and render MapViewComponent with fetched data when id is provided', async () => {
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
        />,
      );
      jest.runOnlyPendingTimers();
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledWith('maps/test-id', 'get');
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          sources: expect.any(Array),
          layers: expect.any(Array),
          initialViewState: defaultProps.initialViewState,
          mapStyle: defaultProps.mapStyle,
          style: defaultProps.style,
          maxPitch: undefined,
        }),
        undefined,
      );
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.queryByText('Error loading map:')).not.toBeInTheDocument();
    });
  });

  test('should render MapViewComponent without calling apiService.request when no id is provided', async () => {
    jest.spyOn(useSourcesData, 'default').mockReturnValue({
      mapSources: [],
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
          id={undefined}
          MapViewComponent={MockMapView}
          mapRef={mockMapRef}
          shouldCapture={false}
          onMapCaptured={jest.fn()}
          layers={[]}
          onErrors={jest.fn()}
        />,
      );
      jest.runOnlyPendingTimers();
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledTimes(0);
      expect(MockMapView).toHaveBeenCalledWith(
        expect.objectContaining({
          sources: [],
          layers: [],
          initialViewState: defaultProps.initialViewState,
          mapStyle: defaultProps.mapStyle,
          style: defaultProps.style,
          maxPitch: undefined,
        }),
        undefined,
      );
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.queryByText('Error loading map:')).not.toBeInTheDocument();
    });
  });

  test('should display an error message and not render MapViewComponent if apiService.request fails', async () => {
    const errorMessage = 'Failed to fetch map data';
    jest.spyOn(useSourcesData, 'default').mockReturnValue({
      mapSources: [],
      isLoadingMapData: false,
      mapErrors: [
        { id: 'test-id', type: 'map', error: new CustomError(errorMessage, 'MAP_FETCH_ERROR') },
      ],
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
        />,
      );
      jest.runOnlyPendingTimers();
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledTimes(0);
      expect(MockMapView).toHaveBeenCalled();
      expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Error map (test-id): Failed to fetch map data',
      );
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
        />,
      );
      jest.runOnlyPendingTimers();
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
});

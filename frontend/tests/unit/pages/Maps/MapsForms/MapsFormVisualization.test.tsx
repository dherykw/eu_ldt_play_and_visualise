import { render, screen } from '@testing-library/react';
import { MapRef } from 'react-map-gl/maplibre';
import React from 'react';
import MapsFormVisualization from '../../../../../src/pages/Maps/MapsForms/MapsFormVisualization';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import MapController from '../../../../../src/components/Maps/MapController';
import MapView from '../../../../../src/components/Maps/MapView';

// Mock MapController and MapView to avoid actual map rendering issues in tests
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
};

const renderComponent = (props?: Partial<React.ComponentProps<typeof MapsFormVisualization>>) => {
  const defaultProps = {
    id: 'test-map-id',
    mapStyle: 'mapbox://styles/mapbox/streets-v11',
    mapRef: React.createRef<MapRef | null>(),
    shouldCapture: false,
    onMapCaptured: jest.fn(),
  };
  const mergedProps = { ...defaultProps, ...props };

  return render(
    <ApiServiceContext.Provider value={mockApiService}>
      <MapsFormVisualization
        id={mergedProps.id}
        mapStyle={mergedProps.mapStyle}
        mapRef={mergedProps.mapRef}
        shouldCapture={mergedProps.shouldCapture}
        onMapCaptured={mergedProps.onMapCaptured}
      />
    </ApiServiceContext.Provider>,
  );
};

describe('MapsFormVisualization', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  it('renders without crashing and displays MapController', () => {
    renderComponent();
    expect(screen.getByTestId('mock-map-controller')).toBeInTheDocument();
  });

  it('passes correct id and mapStyle props to MapController', () => {
    const mockMapRef = React.createRef<MapRef | null>();
    const mockOnMapCaptured = jest.fn();
    const testProps = {
      id: 'another-test-id',
      mapStyle: 'mapbox://styles/mapbox/satellite-v9',
      mapRef: mockMapRef,
      shouldCapture: true,
      onMapCaptured: mockOnMapCaptured,
    };

    renderComponent(testProps);

    expect(MapController).toHaveBeenCalledWith(
      expect.objectContaining({
        id: testProps.id,
        mapStyle: testProps.mapStyle,
        apiService: mockApiService,
        initialViewState: {
          longitude: -3.7,
          latitude: 40.0,
          zoom: 4,
          pitch: 0,
          bearing: 0,
        },
        style: { width: '1024px', height: '768px' },
        maxPitch: 0,
        MapViewComponent: MapView,
        mapRef: testProps.mapRef,
        shouldCapture: testProps.shouldCapture,
        onMapCaptured: testProps.onMapCaptured,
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
          longitude: -3.7,
          latitude: 40.0,
          zoom: 4,
          pitch: 0,
          bearing: 0,
        },
        mapStyle: 'mapbox://styles/mapbox/streets-v11',
        style: { width: '1024px', height: '768px' },
        maxPitch: 0,
        MapViewComponent: MapView,
        mapRef: expect.any(Object),
        shouldCapture: false,
        onMapCaptured: expect.any(Function),
      }),
      undefined,
    );
  });

  it('passes the hardcoded initialViewState, style, maxPitch, and MapViewComponent to MapController', () => {
    renderComponent();
    expect(MapController).toHaveBeenCalledWith(
      expect.objectContaining({
        initialViewState: {
          longitude: -3.7,
          latitude: 40.0,
          zoom: 4,
          pitch: 0,
          bearing: 0,
        },
        style: { width: '1024px', height: '768px' },
        maxPitch: 0,
        MapViewComponent: MapView,
        apiService: mockApiService,
        mapRef: expect.any(Object),
        shouldCapture: false,
        onMapCaptured: expect.any(Function),
      }),
      undefined,
    );
  });
});

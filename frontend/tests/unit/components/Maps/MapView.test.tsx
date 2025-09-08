import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  ErrorEvent,
  MapProps,
  MapRef,
  ViewStateChangeEvent,
  StyleSpecification,
} from 'react-map-gl/maplibre';
import { ReactNode, RefObject } from 'react';
import type { Map as MaplibreMap } from 'maplibre-gl';
import MapView from '../../../../src/components/Maps/MapView';
import { LayerConfig, MapSource } from '../../../../src/components/Maps/maps.interfaces';
import { mapLayerConfigToLayerProps } from '../../../../src/utils/mapUtils';
import useMapCapture from '../../../../src/hooks/useMapCapture';

let globalCapturedOnMoveProp: MapProps['onMove'] | undefined;
let globalCapturedOnErrorProp: MapProps['onError'] | undefined;

const mockMapInstance = {
  loaded: jest.fn(() => true),
  isMoving: jest.fn(() => false),
  isZooming: jest.fn(() => false),
  isRotating: jest.fn(() => false),
  once: jest.fn((_event, callback) => callback()),
  getCanvas: jest.fn(() => ({
    toDataURL: jest.fn(() => 'data:image/png;base64,mockImageData'),
  })),
  getLayer: jest.fn(() => true),
  removeLayer: jest.fn(),
};

const mockMapRef = {
  current: {
    getMap: jest.fn(() => mockMapInstance as unknown as MaplibreMap),
  },
} as unknown as RefObject<MapRef>;

interface MockMapComponentProps
  extends Pick<MapProps, 'initialViewState' | 'maxPitch' | 'style' | 'onMove' | 'onError'> {
  readonly children: ReactNode;
  readonly ref: RefObject<MapRef>;
}

interface MockSourceComponentProps {
  readonly id: string;
  readonly children: ReactNode;
}

interface MockLayerComponentProps {
  readonly id: string;
  readonly children: ReactNode;
}

jest.mock('react-map-gl/maplibre', () => ({
  __esModule: true,
  default: ({ children, style, ref, onMove, onError }: MockMapComponentProps) => {
    globalCapturedOnMoveProp = onMove;
    globalCapturedOnErrorProp = onError;
    if (ref) {
      // eslint-disable-next-line no-param-reassign
      ref.current = {
        getMap: () => mockMapInstance as unknown as MaplibreMap,
      } as MapRef;
    }
    return (
      <div data-testid="mock-map" style={style} tabIndex={-1}>
        {children}
      </div>
    );
  },
  Map: ({ children, style, ref, onError }: MockMapComponentProps) => {
    globalCapturedOnErrorProp = onError;
    if (ref) {
      // eslint-disable-next-line no-param-reassign
      ref.current = {
        getMap: () => mockMapInstance as unknown as MaplibreMap,
      } as MapRef;
    }
    return (
      <div data-testid="mock-map" style={style} tabIndex={-1}>
        {children}
      </div>
    );
  },
  Source: ({ id, children }: MockSourceComponentProps) => (
    <div data-testid={`mock-source-${id}`}>{children}</div>
  ),
  Layer: ({ id, children }: MockLayerComponentProps) => (
    <div data-testid={`mock-layer-${id}`}>{children}</div>
  ),
  NavigationControl: () => <div data-testid="mock-navigation-control" />,
}));
jest.mock('../../../../src/hooks/useMapCapture', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    imageUrl: null,
    captureMap: jest.fn(),
    isCapturing: false,
    error: null,
  })),
}));

const mockUseMapCapture = useMapCapture as jest.MockedFunction<typeof useMapCapture>;

describe('MapView', () => {
  const mockInitialViewState = {
    longitude: 0,
    latitude: 0,
    zoom: 10,
    bearing: 0,
    pitch: 0,
  };
  const mockMapStyle: StyleSpecification = { version: 8, sources: {}, layers: [] };
  const mockStyle = { width: '100%', height: '100%' };
  const mockOnMapCaptured = jest.fn();
  const mockOnMapError = jest.fn();

  beforeEach(() => {
    mockMapInstance.loaded.mockClear();
    mockMapInstance.isMoving.mockClear();
    mockMapInstance.isZooming.mockClear();
    mockMapInstance.isRotating.mockClear();
    mockMapInstance.once.mockClear();
    mockMapInstance.getCanvas().toDataURL.mockClear();
    mockMapInstance.getLayer.mockClear();
    mockMapInstance.removeLayer.mockClear();
    mockOnMapCaptured.mockClear();
    mockOnMapError.mockClear();
    mockUseMapCapture.mockClear();
    mockUseMapCapture.mockReturnValue({
      imageUrl: null,
      captureMap: jest.fn(),
      isCapturing: false,
      error: null,
    });
  });

  it('should render the Map component with correct props', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.getByTestId('mock-map')).toBeInTheDocument();
  });

  it('should use the provided mapRef prop if available', () => {
    const customMapRef: React.RefObject<MapRef | null> = { current: null };
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={customMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );

    expect(customMapRef.current?.getMap()).toBe(mockMapInstance);
  });

  it('should use internalMapRef if mapRef prop is not provided', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={{ current: null }}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.getByTestId('mock-map')).toBeInTheDocument();
  });

  it('should render Source components for each source', () => {
    const mockSources: MapSource[] = [
      { id: 'source1', type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      { id: 'source2', type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    ];
    render(
      <MapView
        sources={mockSources}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.getByTestId('mock-source-source1')).toBeInTheDocument();
    expect(screen.getByTestId('mock-source-source2')).toBeInTheDocument();
  });

  it('should render Layer components for each layer', () => {
    const mockLayers: LayerConfig[] = [
      {
        id: 'layer1',
        rhfId: 'layer1',
        configuration: {
          type: 'fill',
          source: 'source1',
          beforeKey: 'some-before-key-1',
          key: 'some-key-1',
        },
      },
      {
        id: 'layer2',
        rhfId: 'layer2',
        configuration: {
          type: 'line',
          source: 'source2',
          beforeKey: 'some-before-key-2',
          key: 'some-key-2',
        },
      },
    ];
    const convertedLayers = mockLayers.map(mapLayerConfigToLayerProps);
    render(
      <MapView
        sources={[]}
        layers={convertedLayers}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.getByTestId('mock-layer-some-key-1')).toBeInTheDocument();
    expect(screen.getByTestId('mock-layer-some-key-2')).toBeInTheDocument();
  });

  it('should render NavigationControl', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.getByTestId('mock-navigation-control')).toBeInTheDocument();
  });

  it('should handle empty sources and layers arrays', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.queryByTestId(/mock-source-/)).not.toBeInTheDocument();
    expect(screen.queryByTestId(/mock-layer-/)).not.toBeInTheDocument();
    expect(screen.getByTestId('mock-map')).toBeInTheDocument();
    expect(screen.getByTestId('mock-navigation-control')).toBeInTheDocument();
  });

  it('should display the current zoom level', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
  });

  it('should call captureMap when shouldCapture is true', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture
        maxBytesForImage={2000000}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(mockUseMapCapture().captureMap).toHaveBeenCalledWith(
      expect.any(HTMLDivElement),
      2000000,
    );
  });

  it('should call onMapCaptured with imageUrl when imageUrl is available', () => {
    const mockImageUrl = 'data:image/png;base64,testImage';
    mockUseMapCapture.mockReturnValue({
      imageUrl: mockImageUrl,
      captureMap: jest.fn(),
      isCapturing: false,
      error: null,
    });

    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );

    expect(mockOnMapCaptured).toHaveBeenCalledWith(mockImageUrl, undefined);
  });

  it('should call onMapCaptured with error when captureError is available', () => {
    const mockError = new Error('Capture failed');
    mockUseMapCapture.mockReturnValue({
      imageUrl: null,
      captureMap: jest.fn(),
      isCapturing: false,
      error: mockError,
    });

    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );

    expect(mockOnMapCaptured).toHaveBeenCalledWith(null, mockError.message);
  });

  it('should display loading message when isLoadingMapData is true', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData
      />,
    );
    expect(screen.getByText('Loading map...')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-map')).toBeInTheDocument();
  });

  it('should use the default map style when an invalid mapStyle is provided', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={undefined} // Invalid mapStyle
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );
    expect(screen.getByTestId('mock-map')).toBeInTheDocument();
  });
});

describe('MapView keyboard pan behavior', () => {
  const mockInitialViewState = {
    longitude: 0,
    latitude: 0,
    zoom: 10,
    bearing: 0,
    pitch: 0,
  };
  const mockMapStyle: StyleSpecification = { version: 8, sources: {}, layers: [] };
  const mockStyle = { width: '100%', height: '100%' };
  const mockOnMapCaptured = jest.fn();
  const mockOnMapError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    globalCapturedOnMoveProp = undefined;
    globalCapturedOnErrorProp = undefined;
  });

  it('should call onMove when pan with keyboard', async () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();

    const mapElement = screen.getByTestId('mock-map');
    mapElement.focus();
    await userEvent.keyboard('{ArrowRight}');

    const panAmount = 0.1;
    const pannedRightViewState = {
      longitude: mockInitialViewState.longitude + panAmount,
      latitude: mockInitialViewState.latitude,
      zoom: mockInitialViewState.zoom,
    };

    if (globalCapturedOnMoveProp) {
      act(() => {
        globalCapturedOnMoveProp!({
          viewState: pannedRightViewState,
          originalEvent: new KeyboardEvent('keydown', { key: 'ArrowRight' }),
          type: 'move',
          target: mockMapInstance as unknown as MaplibreMap,
        } as unknown as ViewStateChangeEvent);
      });
    } else {
      throw new Error('onMove prop was not captured by the mock Map component.');
    }

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();

    await userEvent.keyboard('{ArrowUp}');
    const pannedUpViewState = {
      longitude: pannedRightViewState.longitude,
      latitude: pannedRightViewState.latitude + panAmount,
      zoom: mockInitialViewState.zoom,
    };

    if (globalCapturedOnMoveProp) {
      act(() => {
        globalCapturedOnMoveProp!({
          viewState: pannedUpViewState,
          originalEvent: new KeyboardEvent('keydown', { key: 'ArrowUp' }),
          type: 'move',
          target: mockMapInstance as unknown as MaplibreMap,
        } as unknown as ViewStateChangeEvent);
      });
    } else {
      throw new Error('onMove prop was not captured by the mock Map component.');
    }

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
  });

  it('should call onMove when rotate with keyboard', async () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();

    const mapElement = screen.getByTestId('mock-map');
    mapElement.focus();
    await userEvent.keyboard('{Shift>}{ArrowRight}');

    const rotateAmount = 15; // degrees
    const rotatedViewState = {
      longitude: mockInitialViewState.longitude,
      latitude: mockInitialViewState.latitude,
      zoom: mockInitialViewState.zoom,
      bearing: mockInitialViewState.bearing
        ? mockInitialViewState.bearing + rotateAmount
        : rotateAmount,
    };

    if (globalCapturedOnMoveProp) {
      act(() => {
        globalCapturedOnMoveProp!({
          viewState: rotatedViewState,
          originalEvent: new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true }),
          type: 'rotate',
          target: mockMapInstance as unknown as MaplibreMap,
        } as unknown as ViewStateChangeEvent);
      });
    } else {
      throw new Error('onMove prop was not captured by the mock Map component.');
    }

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
  });

  it('should call onMove when pitch with keyboard', async () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();

    const mapElement = screen.getByTestId('mock-map');
    mapElement.focus();
    await userEvent.keyboard('{Shift>}{ArrowDown}');

    const pitchAmount = 10; // degrees
    const pitchedViewState = {
      longitude: mockInitialViewState.longitude,
      latitude: mockInitialViewState.latitude,
      zoom: mockInitialViewState.zoom,
      bearing: mockInitialViewState.bearing,
      pitch: mockInitialViewState.pitch ? mockInitialViewState.pitch + pitchAmount : pitchAmount,
    };

    if (globalCapturedOnMoveProp) {
      act(() => {
        globalCapturedOnMoveProp!({
          viewState: pitchedViewState,
          originalEvent: new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }),
          type: 'pitch',
          target: mockMapInstance as unknown as MaplibreMap,
        } as unknown as ViewStateChangeEvent);
      });
    } else {
      throw new Error('onMove prop was not captured by the mock Map component.');
    }

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
  });

  it('should call onMapError when an error occurs', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
      />,
    );

    const maplibreErrorEvent: ErrorEvent = {
      type: 'error',
      target: mockMapInstance as unknown as MaplibreMap,
      originalEvent: undefined,
      error: new Error('Map loading failed'),
    };

    if (globalCapturedOnErrorProp) {
      act(() => {
        globalCapturedOnErrorProp!(maplibreErrorEvent);
      });
    } else {
      throw new Error('onError prop was not captured by the mock Map component.');
    }

    const expectedErrorObject = {
      type: 'map',
      error: {
        name: 'Error',
        message: 'Map loading failed',
        code: 'map-load-error',
      },
      id: 'map-load-error',
    };

    expect(mockOnMapError).toHaveBeenCalledWith(expectedErrorObject);
  });
});

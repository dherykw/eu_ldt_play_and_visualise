import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  MapProps,
  SourceProps,
  LayerProps,
  MapRef,
  ViewStateChangeEvent,
} from 'react-map-gl/maplibre';
import { ReactNode, RefObject } from 'react';
import type { Map as MaplibreMap } from 'maplibre-gl';
import MapView, {
  mapGenericSourceToSourceProps,
  mapGenericLayerToLayerProps,
} from '../../../../src/components/Maps/MapView';
import { LayerConfig, SourceConfig } from '../../../../src/components/Maps/maps.interfaces';

let globalCapturedOnMoveProp: MapProps['onMove'] | undefined;

// Mock Maplibre Map instance
const mockMapInstance = {
  loaded: jest.fn(() => true),
  isMoving: jest.fn(() => false),
  isZooming: jest.fn(() => false),
  isRotating: jest.fn(() => false),
  once: jest.fn((_event, callback) => callback()),
  getCanvas: jest.fn(() => ({
    toDataURL: jest.fn(() => 'data:image/png;base64,mockImageData'),
  })),
};

// Mock MapRef object
const mockMapRef = {
  current: {
    getMap: jest.fn(() => mockMapInstance as unknown as MaplibreMap),
  },
} as unknown as RefObject<MapRef>;

// mock prop interfaces
interface MockMapComponentProps
  extends Pick<MapProps, 'initialViewState' | 'mapStyle' | 'maxPitch' | 'style' | 'onMove'> {
  children: ReactNode;
  ref?: RefObject<MapRef>; // eslint-disable-line react/require-default-props
}

interface MockSourceComponentProps {
  id: string;
  children?: ReactNode; // eslint-disable-line react/require-default-props
}

interface MockLayerComponentProps {
  id: string;
  children?: ReactNode; // eslint-disable-line react/require-default-props
}

// Mock the react-map-gl/maplibre components
jest.mock('react-map-gl/maplibre', () => ({
  __esModule: true,
  default: ({ children, style, ref, onMove }: MockMapComponentProps) => {
    globalCapturedOnMoveProp = onMove;
    if (ref) {
      // eslint-disable-next-line no-param-reassign
      (ref as RefObject<MapRef>).current = {
        getMap: () => mockMapInstance as unknown as MaplibreMap,
      } as MapRef;
    }
    return (
      <div data-testid="mock-map" style={style} tabIndex={-1}>
        {children}
      </div>
    );
  },
  Map: ({ children, style, ref }: MockMapComponentProps) => {
    if (ref) {
      // eslint-disable-next-line no-param-reassign
      (ref as RefObject<MapRef>).current = {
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

describe('mapGenericSourceToSourceProps', () => {
  it('should correctly map a geojson source', () => {
    const source: SourceConfig = {
      id: 'test-geojson-source',
      type: 'geojson',
      url: 'http://example.com/geojson',
      configuration: { cluster: true },
    };
    const expected: SourceProps = {
      id: 'test-geojson-source',
      type: 'geojson',
      data: 'http://example.com/geojson',
      cluster: true,
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should correctly map a vector source', () => {
    const source: SourceConfig = {
      id: 'test-vector-source',
      type: 'vector',
      url: 'http://example.com/vector',
      configuration: { tiles: ['http://example.com/tiles/{z}/{x}/{y}.pbf'] },
    };
    const expected: SourceProps = {
      id: 'test-vector-source',
      type: 'vector',
      url: 'http://example.com/vector',
      tiles: ['http://example.com/tiles/{z}/{x}/{y}.pbf'],
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should default to geojson type if source type is unknown', () => {
    const source: SourceConfig = {
      id: 'test-unknown-source',
      type: 'unknown' as 'geojson', // Cast to satisfy type, but test unknown behavior
      url: 'http://example.com/unknown',
      configuration: {},
    };
    const expected: SourceProps = {
      id: 'test-unknown-source',
      type: 'geojson',
      data: 'http://example.com/unknown',
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should handle empty configuration', () => {
    const source: SourceConfig = {
      id: 'test-empty-config',
      type: 'geojson',
      url: 'http://example.com/empty',
      configuration: {},
    };
    const expected: SourceProps = {
      id: 'test-empty-config',
      type: 'geojson',
      data: 'http://example.com/empty',
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });

  it('should handle undefined configuration', () => {
    const source: SourceConfig = {
      id: 'test-undefined-config',
      type: 'geojson',
      url: 'http://example.com/undefined',
      configuration: undefined,
    };
    const expected: SourceProps = {
      id: 'test-undefined-config',
      type: 'geojson',
      data: 'http://example.com/undefined',
    };
    expect(mapGenericSourceToSourceProps(source)).toEqual(expected);
  });
});

describe('mapGenericLayerToLayerProps', () => {
  it('should correctly map a layer without a source (background type)', () => {
    const layer: LayerConfig = {
      id: 'test-background-layer',
      type: 'background',
      source: 'some-source-id', // Should be omitted
      configuration: { paint: { 'background-color': '#fff' } },
    };
    const expected: LayerProps = {
      id: 'test-background-layer',
      type: 'background',
      paint: { 'background-color': '#fff' },
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should correctly map a layer without a source (custom type)', () => {
    const layer: LayerConfig = {
      id: 'test-custom-layer',
      type: 'custom',
      source: 'some-source-id', // Should be omitted
      configuration: { render: () => {} },
    };
    const expected: LayerProps = {
      id: 'test-custom-layer',
      type: 'custom',
      render: expect.any(Function),
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should correctly map a layer with a source (fill type)', () => {
    const layer: LayerConfig = {
      id: 'test-fill-layer',
      type: 'fill',
      source: 'geojson-source',
      configuration: { paint: { 'fill-color': 'red' } },
    };
    const expected: LayerProps = {
      id: 'test-fill-layer',
      type: 'fill',
      source: 'geojson-source',
      paint: { 'fill-color': 'red' },
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should handle empty configuration', () => {
    const layer: LayerConfig = {
      id: 'test-empty-config-layer',
      type: 'line',
      source: 'vector-source',
      configuration: {},
    };
    const expected: LayerProps = {
      id: 'test-empty-config-layer',
      type: 'line',
      source: 'vector-source',
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });

  it('should handle undefined configuration', () => {
    const layer: LayerConfig = {
      id: 'test-undefined-config-layer',
      type: 'line',
      source: 'vector-source',
      configuration: undefined,
    };
    const expected: LayerProps = {
      id: 'test-undefined-config-layer',
      type: 'line',
      source: 'vector-source',
    };
    expect(mapGenericLayerToLayerProps(layer)).toEqual(expected);
  });
});

describe('MapView', () => {
  const mockInitialViewState = {
    longitude: 0,
    latitude: 0,
    zoom: 10,
  };
  const mockMapStyle = 'http://test.tld/mock-style';
  const mockStyle = { width: '100%', height: '100%' };
  const mockOnMapCaptured = jest.fn();

  beforeEach(() => {
    mockMapInstance.loaded.mockClear();
    mockMapInstance.isMoving.mockClear();
    mockMapInstance.isZooming.mockClear();
    mockMapInstance.isRotating.mockClear();
    mockMapInstance.once.mockClear();
    mockMapInstance.getCanvas().toDataURL.mockClear();
    mockOnMapCaptured.mockClear();
  });

  it('should render the Map component with correct props', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
      />,
    );
    expect(screen.getByTestId('mock-map')).toBeInTheDocument();
    // Further assertions on Map props would require more sophisticated mocking
    // or direct prop access
  });

  it('should render Source components for each source', () => {
    const mockSources: SourceConfig[] = [
      { id: 'source1', type: 'geojson', url: 'url1', configuration: {} },
      { id: 'source2', type: 'vector', url: 'url2', configuration: {} },
    ];
    render(
      <MapView
        sources={mockSources}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
      />,
    );
    expect(screen.getByTestId('mock-source-source1')).toBeInTheDocument();
    expect(screen.getByTestId('mock-source-source2')).toBeInTheDocument();
  });

  it('should render Layer components for each layer', () => {
    const mockLayers: LayerConfig[] = [
      { id: 'layer1', type: 'fill', source: 'source1', configuration: {} },
      { id: 'layer2', type: 'line', source: 'source2', configuration: {} },
    ];
    render(
      <MapView
        sources={[]}
        layers={mockLayers}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
      />,
    );
    expect(screen.getByTestId('mock-layer-layer1')).toBeInTheDocument();
    expect(screen.getByTestId('mock-layer-layer2')).toBeInTheDocument();
  });

  it('should render NavigationControl', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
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
        mapStyle={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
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
        mapStyle={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
  });
});

describe('MapView keyboard pan behavior', () => {
  const mockInitialViewState = {
    longitude: 0,
    latitude: 0,
    zoom: 10,
  };
  const mockMapStyle = 'http://test.tld/mock-style';
  const mockStyle = { width: '100%', height: '100%' };
  const mockOnMapCaptured = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    globalCapturedOnMoveProp = undefined;
  });

  it('should call onMove when pan with keyboard', async () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
        mapRef={mockMapRef}
        shouldCapture={false}
        onMapCaptured={mockOnMapCaptured}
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
      globalCapturedOnMoveProp({
        viewState: pannedRightViewState,
        originalEvent: new KeyboardEvent('keydown', { key: 'ArrowRight' }),
        type: 'move',
        target: mockMapInstance as unknown as MaplibreMap,
      } as unknown as ViewStateChangeEvent);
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
      globalCapturedOnMoveProp({
        viewState: pannedUpViewState,
        originalEvent: new KeyboardEvent('keydown', { key: 'ArrowUp' }),
        type: 'move',
        target: mockMapInstance as unknown as MaplibreMap,
      } as unknown as ViewStateChangeEvent);
    } else {
      throw new Error('onMove prop was not captured by the mock Map component.');
    }

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
  });
});

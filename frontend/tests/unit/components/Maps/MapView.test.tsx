import { render, screen } from '@testing-library/react';
import { MapProps, SourceProps, LayerProps } from 'react-map-gl/maplibre';
import { ReactNode } from 'react';
import MapView, {
  mapGenericSourceToSourceProps,
  mapGenericLayerToLayerProps,
} from '../../../../src/components/Maps/MapView';
import { SourceConfig, GenericLayerConfig } from '../../../../src/hooks/useLayerManager';

// mock prop interfaces
interface MockMapComponentProps
  extends Pick<MapProps, 'initialViewState' | 'mapStyle' | 'maxPitch' | 'style'> {
  children: ReactNode;
}

interface MockSourceComponentProps {
  id: string;
  children: ReactNode;
}

interface MockLayerComponentProps {
  id: string;
  children: ReactNode;
}

// Mock the react-map-gl/maplibre components
jest.mock('react-map-gl/maplibre', () => ({
  __esModule: true,
  default: ({ children, style }: MockMapComponentProps) => (
    <div data-testid="mock-map" style={style}>
      {children}
    </div>
  ),
  Map: ({ children, style }: MockMapComponentProps) => (
    <div data-testid="mock-map" style={style}>
      {children}
    </div>
  ),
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
    const layer: GenericLayerConfig = {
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
    const layer: GenericLayerConfig = {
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
    const layer: GenericLayerConfig = {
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
    const layer: GenericLayerConfig = {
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
    const layer: GenericLayerConfig = {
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
  const mockMapStyle = 'mapbox://styles/mapbox/streets-v11';
  const mockStyle = { width: '100%', height: '100%' };

  it('should render the Map component with correct props', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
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
      />,
    );
    expect(screen.getByTestId('mock-source-source1')).toBeInTheDocument();
    expect(screen.getByTestId('mock-source-source2')).toBeInTheDocument();
  });

  it('should render Layer components for each layer', () => {
    const mockLayers: GenericLayerConfig[] = [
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
      />,
    );
    expect(screen.getByTestId('mock-navigation-control')).toBeInTheDocument();
  });

  it('should handle maxPitch prop', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
        maxPitch={60}
      />,
    );
    // Assertions for maxPitch would require inspecting the mocked Map component's props
    // For now, just ensure it renders without error.
  });

  it('should handle empty sources and layers arrays', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={mockInitialViewState}
        mapStyle={mockMapStyle}
        style={mockStyle}
      />,
    );
    expect(screen.queryByTestId(/mock-source-/)).not.toBeInTheDocument();
    expect(screen.queryByTestId(/mock-layer-/)).not.toBeInTheDocument();
    expect(screen.getByTestId('mock-map')).toBeInTheDocument();
    expect(screen.getByTestId('mock-navigation-control')).toBeInTheDocument();
  });
});

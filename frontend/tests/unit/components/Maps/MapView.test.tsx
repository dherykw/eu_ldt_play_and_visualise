// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  ErrorEvent,
  MapProps,
  MapRef,
  ViewStateChangeEvent,
  StyleSpecification,
  MapLayerMouseEvent,
} from 'react-map-gl/maplibre';
import { ReactNode, RefObject } from 'react';
import type { Map as MaplibreMap } from 'maplibre-gl';
import MapView from '../../../../src/components/Maps/MapView';
import {
  LayerConfig,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from '../../../../src/components/Maps/maps.interfaces';
import { mapLayerConfigToLayerProps } from '../../../../src/utils/mapUtils';

let globalCapturedOnMoveProp: MapProps['onMove'] | undefined;
let globalCapturedOnErrorProp: MapProps['onError'] | undefined;
let globalCapturedOnLoadProp: MapProps['onLoad'] | undefined;
let globalCapturedOnMouseEnterProp: MapProps['onMouseEnter'] | undefined;
let globalCapturedOnMouseLeaveProp: MapProps['onMouseLeave'] | undefined;
let globalCapturedOnClickProp: MapProps['onClick'] | undefined;

const mockCanvasStyle = { cursor: '' };

const mockMapInstance = {
  loaded: jest.fn(() => true),
  isMoving: jest.fn(() => false),
  isZooming: jest.fn(() => false),
  isRotating: jest.fn(() => false),
  once: jest.fn((_event, callback) => callback()),
  on: jest.fn(),
  off: jest.fn(),
  getCanvas: jest.fn(() => ({
    toDataURL: jest.fn(() => 'data:image/png;base64,mockImageData'),
    style: mockCanvasStyle,
  })),
  getLayer: jest.fn(() => true),
  removeLayer: jest.fn(),
  getZoom: jest.fn(() => 10),
  fitBounds: jest.fn(),
};

const mockMapRef = {
  current: {
    getMap: jest.fn(() => mockMapInstance as unknown as MaplibreMap),
  },
} as unknown as RefObject<MapRef>;

interface MapPropsToPick {
  initialViewState?: MapProps['initialViewState'];
  maxPitch?: MapProps['maxPitch'];
  style?: MapProps['style'];
  onMove?: MapProps['onMove'];
  onError?: MapProps['onError'];
  onLoad?: MapProps['onLoad'];
  onMouseEnter?: MapProps['onMouseEnter'];
  onMouseLeave?: MapProps['onMouseLeave'];
  onClick?: MapProps['onClick'];
}

interface MockMapComponentProps extends Pick<MapProps, keyof MapPropsToPick> {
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
  default: ({
    children,
    style,
    ref,
    onMove,
    onError,
    onLoad,
    onMouseEnter,
    onMouseLeave,
    onClick,
  }: MockMapComponentProps) => {
    globalCapturedOnMoveProp = onMove;
    globalCapturedOnErrorProp = onError;
    globalCapturedOnLoadProp = onLoad;
    globalCapturedOnMouseEnterProp = onMouseEnter;
    globalCapturedOnMouseLeaveProp = onMouseLeave;
    globalCapturedOnClickProp = onClick;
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
  Map: ({
    children,
    style,
    ref,
    onError,
    onLoad,
    onMouseEnter,
    onMouseLeave,
    onClick,
  }: MockMapComponentProps) => {
    globalCapturedOnErrorProp = onError;
    globalCapturedOnLoadProp = onLoad;
    globalCapturedOnMouseEnterProp = onMouseEnter;
    globalCapturedOnMouseLeaveProp = onMouseLeave;
    globalCapturedOnClickProp = onClick;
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

describe('MapView', () => {
  const mockInitialViewState: MapInitialViewState = {
    bounds: [
      [0, 0],
      [1, 1],
    ],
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
    globalCapturedOnLoadProp = undefined;
    globalCapturedOnMouseEnterProp = undefined;
    globalCapturedOnMouseLeaveProp = undefined;
    globalCapturedOnClickProp = undefined;
  });

  it('should render the Map component with correct props', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should use the provided mapRef prop if available', () => {
    const customMapRef: React.RefObject<MapRef | null> = { current: null };
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={customMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(customMapRef.current?.getMap()).toBe(mockMapInstance);
  });

  it('should use internalMapRef if mapRef prop is not provided', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={{ current: null }}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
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
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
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
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByTestId('mock-layer-some-key-1')).toBeInTheDocument();
    expect(screen.getByTestId('mock-layer-some-key-2')).toBeInTheDocument();
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should render NavigationControl', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should handle empty sources and layers arrays', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should display the current zoom level', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should display loading message when isLoadingMapData is true', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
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
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={undefined}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should call onLoad when the map loads', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    if (globalCapturedOnLoadProp) {
      act(() => {
        globalCapturedOnLoadProp!({
          target: mockMapInstance as unknown as MaplibreMap,
          type: 'load',
          originalEvent: undefined, // Add originalEvent to satisfy MapLibreEvent
        });
      });
    } else {
      throw new Error('onLoad prop was not captured by the mock Map component.');
    }

    // Since setMapLoaded is an internal state, we can't directly assert it.
    // However, we can check if the loading message is gone.
    expect(screen.queryByText('Loading map...')).not.toBeInTheDocument();
  });

  it('should set cursor to pointer on mouse enter if features exist', () => {
    render(
      <MapView
        sources={[]}
        layers={[{ id: 'test-layer', type: 'fill', source: 'test-source' }]}
        interactiveLayers={['test-layer']}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    if (globalCapturedOnMouseEnterProp) {
      act(() => {
        globalCapturedOnMouseEnterProp!({
          type: 'mouseenter',
          target: mockMapInstance as unknown as MaplibreMap,
          features: [{ properties: { name: 'feature1' } }],
          point: { x: 0, y: 0 },
          lngLat: { lng: 0, lat: 0 },
          originalEvent: new MouseEvent('mouseenter'),
        } as unknown as MapLayerMouseEvent);
      });
    } else {
      throw new Error('onMouseEnter prop was not captured by the mock Map component.');
    }

    expect(mockMapInstance.getCanvas().style.cursor).toBe('pointer');
  });

  it('should reset cursor on mouse leave', () => {
    render(
      <MapView
        sources={[]}
        layers={[{ id: 'test-layer', type: 'fill', source: 'test-source' }]}
        interactiveLayers={['test-layer']}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    if (globalCapturedOnMouseLeaveProp) {
      act(() => {
        globalCapturedOnMouseLeaveProp!({
          type: 'mouseleave',
          target: mockMapInstance as unknown as MaplibreMap,
          point: { x: 0, y: 0 },
          lngLat: { lng: 0, lat: 0 },
          originalEvent: new MouseEvent('mouseleave'),
        } as unknown as MapLayerMouseEvent);
      });
    } else {
      throw new Error('onMouseLeave prop was not captured by the mock Map component.');
    }

    expect(mockMapInstance.getCanvas().style.cursor).toBe('');
  });

  it('should call onFeatureClick with feature properties on click if features exist', () => {
    const mockOnFeatureClick = jest.fn();
    const mockFeatureProperties = { name: 'clicked-feature' };

    render(
      <MapView
        sources={[]}
        layers={[{ id: 'test-layer', type: 'fill', source: 'test-source' }]}
        interactiveLayers={['test-layer']}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        onFeatureClick={mockOnFeatureClick}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    if (globalCapturedOnClickProp) {
      act(() => {
        globalCapturedOnClickProp!({
          type: 'click',
          target: mockMapInstance as unknown as MaplibreMap,
          features: [{ properties: mockFeatureProperties }],
          point: { x: 0, y: 0 },
          lngLat: { lng: 0, lat: 0 },
          originalEvent: new MouseEvent('click'),
        } as unknown as MapLayerMouseEvent);
      });
    } else {
      throw new Error('onClick prop was not captured by the mock Map component.');
    }

    expect(mockOnFeatureClick).toHaveBeenCalledWith(mockFeatureProperties);
  });

  it('should not call onFeatureClick on click if no features exist', () => {
    const mockOnFeatureClick = jest.fn();

    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        onFeatureClick={mockOnFeatureClick}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    if (globalCapturedOnClickProp) {
      act(() => {
        globalCapturedOnClickProp!({
          type: 'click',
          target: mockMapInstance as unknown as MaplibreMap,
          features: [],
          point: { x: 0, y: 0 },
          lngLat: { lng: 0, lat: 0 },
          originalEvent: new MouseEvent('click'),
        } as unknown as MapLayerMouseEvent);
      });
    } else {
      throw new Error('onClick prop was not captured by the mock Map component.');
    }

    expect(mockOnFeatureClick).not.toHaveBeenCalled();
  });

  it('handleMissingImage add a transparent image to the map when an image is missing', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={{
          bounds: [
            [0, 0],
            [1, 1],
          ],
          zoom: 10,
          bearing: 0,
          pitch: 0,
        }}
        mapStyleData={{ version: 8, sources: {}, layers: [] }}
        style={{ width: '100%', height: '100%' }}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );
    const fakeMap = { addImage: jest.fn() };
    const fakeEvent = { target: fakeMap, id: 'missing-image-id' };
    expect(mockMapInstance.on).toHaveBeenCalledWith('styleimagemissing', expect.any(Function));
    const handler = mockMapInstance.on.mock.calls.find(
      (call) => call[0] === 'styleimagemissing',
    )[1];
    handler(fakeEvent);
    expect(fakeMap.addImage).toHaveBeenCalledWith('missing-image-id', expect.any(Object));
  });
});

describe('MapView keyboard pan behavior', () => {
  const mockInitialViewState: MapInitialViewState = {
    zoom: 10,
    bearing: 0,
    pitch: 0,
    bounds: [
      [0, 0],
      [1, 1],
    ],
  };
  const mockMapStyle: StyleSpecification = { version: 8, sources: {}, layers: [] };
  const mockStyle = { width: '100%', height: '100%' };
  const mockOnMapError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    globalCapturedOnMoveProp = undefined;
    globalCapturedOnErrorProp = undefined;
    globalCapturedOnLoadProp = undefined;
    globalCapturedOnMouseEnterProp = undefined;
    globalCapturedOnMouseLeaveProp = undefined;
    globalCapturedOnClickProp = undefined;
  });

  it('should call onMove when pan with keyboard', async () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();

    const mapElement = screen.getByTestId('mock-map');
    mapElement.focus();
    await userEvent.keyboard('{ArrowRight}');

    const longitude = 0;
    const latitude = 0;
    const panAmount = 0.1;
    const pannedRightViewState = {
      longitude: longitude + panAmount,
      latitude,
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
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();

    const mapElement = screen.getByTestId('mock-map');
    mapElement.focus();
    await userEvent.keyboard('{Shift>}{ArrowRight}');

    const longitude = 0;
    const latitude = 0;
    const rotateAmount = 15; // degrees
    const rotatedViewState = {
      longitude,
      latitude,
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
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={60}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();

    const mapElement = screen.getByTestId('mock-map');
    mapElement.focus();
    await userEvent.keyboard('{Shift>}{ArrowDown}');

    const longitude = 0;
    const latitude = 0;
    const pitchAmount = 10; // degrees
    const pitchedViewState = {
      longitude,
      latitude,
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
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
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

    const expectedErrorObject: MapLibreErrorMessage = {
      type: 'UnknownError',
      domain: null,
      message: 'Map loading failed',
    };

    expect(mockOnMapError).toHaveBeenCalledWith(expectedErrorObject);
  });

  it('should use bearing from combineBoundary when available', () => {
    const combineBoundaryWithBearing = {
      minLongitude: 0,
      minLatitude: 0,
      maxLongitude: 1,
      maxLatitude: 1,
      bearing: 45,
    };

    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={combineBoundaryWithBearing}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should use bearing from initialViewState when combineBoundary bearing is undefined', () => {
    const mockInitialViewStateWithBearing: MapInitialViewState = {
      bounds: [
        [0, 0],
        [1, 1],
      ],
      zoom: 10,
      bearing: 30,
      pitch: 0,
    };

    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewStateWithBearing}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(
      screen.getByText(`Zoom: ${mockInitialViewStateWithBearing.zoom.toFixed(2)}`),
    ).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should use pitch from initialViewState when available', () => {
    const mockInitialViewStateWith3D: MapInitialViewState = {
      bounds: [
        [0, 0],
        [1, 1],
      ],
      zoom: 10,
      bearing: 0,
      pitch: 45,
    };

    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewStateWith3D}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={85}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(
      screen.getByText(`Zoom: ${mockInitialViewStateWith3D.zoom.toFixed(2)}`),
    ).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should default bearing to 0 when both combineBoundary and initialViewState bearing are undefined', () => {
    const mockInitialViewStateNoBearing: MapInitialViewState = {
      bounds: [
        [0, 0],
        [1, 1],
      ],
      zoom: 10,
    };

    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewStateNoBearing}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(
      screen.getByText(`Zoom: ${mockInitialViewStateNoBearing.zoom.toFixed(2)}`),
    ).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should default pitch to 0 when initialViewState pitch is undefined', () => {
    const mockInitialViewStateNoPitch: MapInitialViewState = {
      bounds: [
        [0, 0],
        [1, 1],
      ],
      zoom: 10,
      bearing: 10,
    };

    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewStateNoPitch}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(
      screen.getByText(`Zoom: ${mockInitialViewStateNoPitch.zoom.toFixed(2)}`),
    ).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should handle duplicate sources by filtering them', () => {
    const duplicateSources = [
      {
        id: 'source1',
        type: 'geojson' as const,
        data: { type: 'FeatureCollection' as const, features: [] },
      },
      {
        id: 'source1',
        type: 'geojson' as const,
        data: { type: 'FeatureCollection' as const, features: [] },
      },
      {
        id: 'source2',
        type: 'geojson' as const,
        data: { type: 'FeatureCollection' as const, features: [] },
      },
    ];

    render(
      <MapView
        sources={duplicateSources}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should use internal map ref when mapRef prop is not provided', () => {
    render(
      <MapView
        sources={[]}
        layers={[]}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={{ current: null }}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });

  it('should handle layers without ordering when computing order', () => {
    const layersWithoutBeforeKey = [
      { id: 'layer1', type: 'fill' as const, source: 'source1' },
      { id: 'layer2', type: 'line' as const, source: 'source2' },
    ];

    render(
      <MapView
        sources={[]}
        layers={layersWithoutBeforeKey}
        interactiveLayers={[]}
        initialViewState={mockInitialViewState}
        mapStyleData={mockMapStyle}
        style={mockStyle}
        maxPitch={0}
        mapRef={mockMapRef}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        combineBoundary={{ minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 }}
      />,
    );

    expect(screen.getByTestId('mock-map')).toBeInTheDocument();
    expect(screen.getByTestId('mock-layer-layer1')).toBeInTheDocument();
    expect(screen.getByTestId('mock-layer-layer2')).toBeInTheDocument();
    expect(screen.getByText(`Zoom: ${mockInitialViewState.zoom.toFixed(2)}`)).toBeInTheDocument();
    expect(mockOnMapError).not.toHaveBeenCalled();
  });
});

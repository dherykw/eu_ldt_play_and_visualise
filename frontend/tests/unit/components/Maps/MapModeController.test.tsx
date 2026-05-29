// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
jest.mock('@babylonjs/core', () => ({
  Engine: jest.fn(),
  Scene: jest.fn(),
  Logger: jest.fn(),
  Mesh: jest.fn(),
  TransformNode: jest.fn(),
}));

jest.mock('@babylonjs/core/XR/webXRDefaultExperience', () => ({
  WebXRDefaultExperience: jest.fn(),
}));

jest.mock('../../../../src/xr/core/SceneBuilder', () => ({
  default: jest.fn(),
}));

jest.mock('../../../../src/xr/core/XRManager', () => ({
  default: jest.fn(),
}));

jest.mock('../../../../src/xr/core/ar/AROverlayControls', () => ({
  default: jest.fn(),
}));

jest.mock('../../../../src/xr/core/ar/ARSessionController', () => ({
  default: jest.fn(),
}));

jest.mock('../../../../src/xr/core/vr/VRSessionController', () => ({
  default: jest.fn(),
}));

jest.mock('../../../../src/components/FirstPersonView/XRButton', () => ({
  XRButton: jest.fn(() => null),
}));

jest.mock('../../../../src/components/FirstPersonView/FirstPersonView', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

jest.mock('../../../../src/components/FirstPersonView/processLayersToGeoJSON', () => ({
  processLayersToGeoJSON: jest.fn(() => ({ type: 'FeatureCollection', features: [] })),
  filterGeoJSONByBoundary: jest.fn((data) => data),
}));

import { act, render, waitFor } from '@testing-library/react';
import { LayerProps } from 'react-map-gl/maplibre';
import type { FirstPersonControllerProps } from '../../../../src/components/FirstPersonView/FirstPersonController';
import MapCompare from '../../../../src/components/Maps/Compare/MapCompare';
import MapModeController from '../../../../src/components/Maps/MapModeController';
import { LayerConfig, MapSource } from '../../../../src/components/Maps/maps.interfaces';
import MapView, { MapViewProps } from '../../../../src/components/Maps/MapView';
import { MAP_MODES } from '../../../../src/config/config.const';
import { IApiService } from '../../../../src/services/api';

jest.mock('../../../../src/components/Maps/Compare/MapCompare');
jest.mock('../../../../src/components/Maps/MapView');
const MockedFirstPersonController = jest.fn<
  React.ReactElement | null,
  [FirstPersonControllerProps]
>(() => null);

jest.mock('../../../../src/components/FirstPersonView/FirstPersonController', () => ({
  FirstPersonController: MockedFirstPersonController,
}));

const MockedMapCompare = MapCompare as unknown as jest.Mock;

// This interface is specific to the props MapCompare receives, solving the type error.
interface CapturedMapCompareProps {
  readonly layers: LayerConfig[];
  readonly sources: MapSource[];
}

let lastReceivedMapCompareProps: CapturedMapCompareProps | null = null;
let lastReceivedMapViewProps: Readonly<MapViewProps> | null = null;

const mockLayersTransformed: LayerProps[] = [
  { id: 'transformed-layer-1', type: 'custom', render: () => null },
];

jest.mock('../../../../src/utils/mapUtils', () => ({
  mapLayerConfigToLayerProps: jest.fn(() => mockLayersTransformed[0]),
  computeTopToBottomOrder: jest.fn((layers: Array<{ id: string }>) => layers.map((l) => l.id)),
}));

const mockLayersBBDD: LayerConfig[] = [
  { id: 'bbdd-layer-1', rhfId: 'rhf-1', configuration: { type: 'raster' } },
];

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('MapModeController', () => {
  beforeEach(() => {
    lastReceivedMapCompareProps = null;
    lastReceivedMapViewProps = null;
    MockedFirstPersonController.mockClear();
    MockedMapCompare.mockImplementation((props: CapturedMapCompareProps) => {
      lastReceivedMapCompareProps = props;
      return <div data-testid="map-compare-component" />;
    });
    (MapView as unknown as jest.Mock).mockImplementation((props: MapViewProps) => {
      lastReceivedMapViewProps = props;
      return <div data-testid="map-view-component" />;
    });
  });

  it('should render MapCompare and pass the correct props when in COMPARE mode', () => {
    render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        interactiveLayers={['interactive-layer']}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.COMPARE}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
      />,
    );

    expect(lastReceivedMapCompareProps).not.toBeNull();
    expect(lastReceivedMapCompareProps?.layers).toEqual(mockLayersBBDD);
    expect(lastReceivedMapCompareProps?.sources).toEqual([]);
  });

  it('should render MapViewComponent with interactiveLayers undefined when in COMPARE mode', () => {
    render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        // @ts-expect-error Testing undefined case
        interactiveLayers={undefined}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.COMPARE}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
      />,
    );

    expect(lastReceivedMapCompareProps).not.toBeNull();
    expect(lastReceivedMapCompareProps?.layers).toEqual(mockLayersBBDD);
    expect(lastReceivedMapCompareProps?.sources).toEqual([]);
  });

  it('should render MapViewComponent with correct props when not in COMPARE mode', () => {
    render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        interactiveLayers={['interactive-layer']}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
      />,
    );

    expect(lastReceivedMapViewProps).not.toBeNull();
    expect(lastReceivedMapViewProps?.layers).toEqual(mockLayersTransformed);
    expect(lastReceivedMapCompareProps).toBeNull();
  });

  it('should render MapViewComponent with interactiveLayers undefined when not in COMPARE mode', () => {
    render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        // @ts-expect-error Testing undefined case
        interactiveLayers={undefined}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
      />,
    );

    expect(lastReceivedMapViewProps).not.toBeNull();
    expect(lastReceivedMapViewProps?.layers).toEqual(mockLayersTransformed);
    expect(lastReceivedMapCompareProps).toBeNull();
  });

  it('should render FirstPersonController when in FIRST_PERSON_VIEW mode', async () => {
    const mockOnFeatureClick = jest.fn();
    const mockOnMapError = jest.fn();

    render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        interactiveLayers={['interactive-layer']}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={mockOnMapError}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.FIRST_PERSON_VIEW}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
        onFeatureClick={mockOnFeatureClick}
      />,
    );

    await waitFor(() => {
      expect(MockedFirstPersonController).toHaveBeenCalled();
    });

    expect(MockedFirstPersonController.mock.calls.length).toBeGreaterThan(0);
    const [callArgs] = MockedFirstPersonController.mock.calls[0];
    expect(callArgs).toBeDefined();
    expect(callArgs.layers).toEqual(mockLayersBBDD);
    expect(callArgs.sources).toEqual([]);
    expect(callArgs.combineBoundary).toEqual({
      minLatitude: 0,
      minLongitude: 0,
      maxLatitude: 1,
      maxLongitude: 1,
    });
    expect(callArgs.onError).toBe(mockOnMapError);
    expect(callArgs.onFeatureClick).toBe(mockOnFeatureClick);
  });

  it('should call onApplyCompareResult and reset compared layers when switching from COMPARE to TWO_D_VIEW mode', () => {
    const mockOnApplyCompareResult = jest.fn();
    let capturedOnComparedLayersChange: ((layers: LayerConfig[] | null) => void) | null = null;

    MockedMapCompare.mockImplementation((props) => {
      capturedOnComparedLayersChange = props.onComparedLayersChange;
      return <div data-testid="map-compare-mock" />;
    });

    const { rerender } = render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        interactiveLayers={['interactive-layer']}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.COMPARE}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
        onApplyCompareResult={mockOnApplyCompareResult}
      />,
    );

    expect(capturedOnComparedLayersChange).toBeDefined();

    const comparedLayers: LayerConfig[] = [
      { id: 'compared-layer', rhfId: 'rhf-compared', configuration: { type: 'raster' } },
    ];

    act(() => {
      capturedOnComparedLayersChange!(comparedLayers);
    });

    rerender(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        interactiveLayers={['interactive-layer']}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
        onApplyCompareResult={mockOnApplyCompareResult}
      />,
    );

    expect(mockOnApplyCompareResult).toHaveBeenCalledWith(comparedLayers);
  });

  it('should pass batchData to MapCompare when in COMPARE mode', () => {
    const mockBatchData = [
      {
        id: 'batch-layer-1',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];

    render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        interactiveLayers={['interactive-layer']}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.COMPARE}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
        batchData={mockBatchData}
      />,
    );

    expect(lastReceivedMapCompareProps).not.toBeNull();
    expect((lastReceivedMapCompareProps as unknown as { batchData: unknown }).batchData).toEqual(
      mockBatchData,
    );
  });

  it('should not pass batchData to MapView when not in COMPARE mode', () => {
    const mockBatchData = [
      {
        id: 'batch-layer-1',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];

    render(
      <MapModeController
        apiService={mockApiService}
        sources={[]}
        layers={mockLayersBBDD}
        interactiveLayers={['interactive-layer']}
        initialViewState={{
          bounds: [
            [0, 1],
            [1, 2],
          ],
          zoom: 1,
        }}
        style={{ width: '100%', height: '100%' }}
        mapRef={{ current: null }}
        onMapError={jest.fn()}
        isLoadingMapData={false}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        is3DEnabled={false}
        combineBoundary={{ minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 }}
        maxPitch={0}
        mapKey=""
        batchData={mockBatchData}
      />,
    );

    expect(lastReceivedMapCompareProps).toBeNull();
    expect(lastReceivedMapViewProps).not.toBeNull();
  });
});

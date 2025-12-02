// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { render } from '@testing-library/react';
import { LayerProps } from 'react-map-gl/maplibre';
import MapModeController from '../../../../src/components/Maps/MapModeController';
import MapCompare from '../../../../src/components/Maps/Compare/MapCompare';
import { MAP_MODES } from '../../../../src/config/config.const';
import { LayerConfig, MapSource } from '../../../../src/components/Maps/maps.interfaces';
import MapView, { MapViewProps } from '../../../../src/components/Maps/MapView';

jest.mock('../../../../src/components/Maps/Compare/MapCompare');
jest.mock('../../../../src/components/Maps/MapView');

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

describe('MapModeController', () => {
  beforeEach(() => {
    lastReceivedMapCompareProps = null;
    lastReceivedMapViewProps = null;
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
});

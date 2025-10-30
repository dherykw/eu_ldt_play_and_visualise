// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { render } from '@testing-library/react';
import MapCompare from '../../../../../src/components/Maps/Compare/MapCompare';
import MapCompareOne from '../../../../../src/components/Maps/Compare/MapCompareOne';

jest.mock('../../../../../src/components/Maps/Compare/MapCompareOne');

const MockedMapCompareOne = MapCompareOne as unknown as jest.Mock;

function MockMapViewComponent() {
  return <div />;
}

const defaultProps = {
  MapViewComponent: MockMapViewComponent,
  sources: [],
  layers: [],
  interactiveLayers: ['layer1'],
  style: { width: '100%', height: '500px' },
  onMapError: jest.fn(),
  isLoadingMapData: false,
  is3DEnabled: true,
  combineBoundary: { minLongitude: 0, minLatitude: 0, maxLongitude: 1, maxLatitude: 1 },
};

describe('MapCompare', () => {
  beforeEach(() => {
    MockedMapCompareOne.mockClear();
  });

  it('should render two MapCompareOne components', () => {
    render(
      <MapCompare
        MapViewComponent={defaultProps.MapViewComponent}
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
    expect(MockedMapCompareOne).toHaveBeenCalledTimes(2);
  });

  it('should pass all required props and undefined for optional props to both children', () => {
    render(
      <MapCompare
        MapViewComponent={defaultProps.MapViewComponent}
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

    const expectedPropsFirst = {
      ...defaultProps,
      style: { ...defaultProps.style, borderBottomLeftRadius: '8px' },
      mapStyleData: undefined,
      onFeatureClick: undefined,
      onLayersChange: expect.any(Function),
    };

    const expectedPropsSecond = {
      ...defaultProps,
      style: { ...defaultProps.style, borderBottomRightRadius: '8px' },
      mapStyleData: undefined,
      maxPitch: undefined,
      onFeatureClick: undefined,
      onLayersChange: expect.any(Function),
    };

    expect(MockedMapCompareOne.mock.calls[0][0]).toEqual(expectedPropsFirst);
    expect(MockedMapCompareOne.mock.calls[1][0]).toEqual(expectedPropsSecond);
  });

  it('should pass optional props to both children when they are provided', () => {
    const optionalProps = {
      mapStyleData: { version: 8 as const, sources: {}, layers: [] },
      onFeatureClick: jest.fn(),
      onLayersChange: expect.any(Function),
    };

    render(
      <MapCompare
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={defaultProps.layers}
        interactiveLayers={defaultProps.interactiveLayers}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
        mapStyleData={optionalProps.mapStyleData}
        onFeatureClick={optionalProps.onFeatureClick}
        is3DEnabled={defaultProps.is3DEnabled}
        combineBoundary={defaultProps.combineBoundary}
      />,
    );

    const expectedPropsFirst = {
      ...defaultProps,
      ...optionalProps,
      style: { ...defaultProps.style, borderBottomLeftRadius: '8px' },
    };

    const expectedPropsSecond = {
      ...defaultProps,
      ...optionalProps,
      style: { ...defaultProps.style, borderBottomRightRadius: '8px' },
    };

    expect(MockedMapCompareOne.mock.calls[0][0]).toEqual(expectedPropsFirst);
    expect(MockedMapCompareOne.mock.calls[1][0]).toEqual(expectedPropsSecond);
  });

  it('should pass optional props as undefined if they are not provided', () => {
    render(
      <MapCompare
        MapViewComponent={defaultProps.MapViewComponent}
        sources={defaultProps.sources}
        layers={defaultProps.layers}
        // @ts-expect-error Testing undefined case
        interactiveLayers={undefined}
        style={defaultProps.style}
        onMapError={defaultProps.onMapError}
        isLoadingMapData={defaultProps.isLoadingMapData}
      />,
    );
    const receivedProps = MockedMapCompareOne.mock.calls[0][0];

    expect(receivedProps.mapStyleData).toBeUndefined();
    expect(receivedProps.maxPitch).toBeUndefined();
    expect(receivedProps.onFeatureClick).toBeUndefined();
  });
});

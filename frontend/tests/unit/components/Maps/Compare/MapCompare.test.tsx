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
import { IApiService } from '../../../../../src/services/api';

jest.mock('../../../../../src/components/PVBatchGeneral/BatchExecutionsContext', () => ({
  useBatchExecutions: () => ({
    selectedExecution: null,
    selectedExecutions: {},
    setSelectedExecution: jest.fn(),
    isBatchLoading: false,
    setIsBatchLoading: jest.fn(),
  }),
}));

jest.mock('../../../../../src/components/Maps/Compare/MapCompareOne');

const MockedMapCompareOne = MapCompareOne as unknown as jest.Mock;

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

const defaultProps = {
  apiService: mockApiService,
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
    expect(MockedMapCompareOne).toHaveBeenCalledTimes(2);
  });

  it('should pass all required props and undefined for optional props to both children', () => {
    render(
      <MapCompare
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

    const expectedPropsFirst = {
      ...defaultProps,
      style: { ...defaultProps.style, borderBottomLeftRadius: '8px' },
      mapStyleData: undefined,
      onFeatureClick: undefined,
      onLayersChange: expect.any(Function),
      batchData: undefined,
      savedBatchExecutionIds: {},
    };

    const expectedPropsSecond = {
      ...defaultProps,
      style: { ...defaultProps.style, borderBottomRightRadius: '8px' },
      mapStyleData: undefined,
      maxPitch: undefined,
      onFeatureClick: undefined,
      onLayersChange: expect.any(Function),
      batchData: undefined,
      savedBatchExecutionIds: {},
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
        apiService={defaultProps.apiService}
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
      batchData: undefined,
      savedBatchExecutionIds: {},
    };

    const expectedPropsSecond = {
      ...defaultProps,
      ...optionalProps,
      style: { ...defaultProps.style, borderBottomRightRadius: '8px' },
      batchData: undefined,
      savedBatchExecutionIds: {},
    };

    expect(MockedMapCompareOne.mock.calls[0][0]).toEqual(expectedPropsFirst);
    expect(MockedMapCompareOne.mock.calls[1][0]).toEqual(expectedPropsSecond);
  });

  it('should pass optional props as undefined if they are not provided', () => {
    render(
      <MapCompare
        apiService={defaultProps.apiService}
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

  it('should pass batchData to both MapCompareOne children', () => {
    const batchData = [
      {
        id: 'layer1',
        batch: {
          parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1'] }],
          executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
        },
      },
    ];

    render(
      <MapCompare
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
      />,
    );

    expect(MockedMapCompareOne.mock.calls[0][0].batchData).toEqual(batchData);
    expect(MockedMapCompareOne.mock.calls[1][0].batchData).toEqual(batchData);
  });

  it('should pass savedBatchExecutionIds as empty object when no selectedExecutions', () => {
    render(
      <MapCompare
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

    expect(MockedMapCompareOne.mock.calls[0][0].savedBatchExecutionIds).toEqual({});
    expect(MockedMapCompareOne.mock.calls[1][0].savedBatchExecutionIds).toEqual({});
  });

  it('should pass selectedExecutions as savedBatchExecutionIds to both children', () => {
    const mockSelectedExecutions = { layer1: 'exec-1', layer2: 'exec-2' };

    jest.resetModules();
    jest.mock('../../../../../src/components/PVBatchGeneral/BatchExecutionsContext', () => ({
      useBatchExecutions: () => ({
        selectedExecution: { layerId: 'layer2', executionId: 'exec-2' },
        selectedExecutions: mockSelectedExecutions,
        setSelectedExecution: jest.fn(),
        isBatchLoading: false,
        setIsBatchLoading: jest.fn(),
      }),
    }));

    render(
      <MapCompare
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

    expect(MockedMapCompareOne.mock.calls[0][0].savedBatchExecutionIds).toBeDefined();
    expect(MockedMapCompareOne.mock.calls[1][0].savedBatchExecutionIds).toBeDefined();
  });
});

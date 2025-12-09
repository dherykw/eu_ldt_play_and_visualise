// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { renderHook, waitFor } from '@testing-library/react';
import { useMapSummaryData } from '../../../src/hooks/useMapSummaryData';
import { DataLayerModel } from '../../../src/models/dataLayers.model';
import { MapLayer, MapPlot } from '../../../src/models/maps.model';
import { MunicipalitiesModel } from '../../../src/models/municipalities.model';
import { PlotsModel } from '../../../src/models/plots.model';
import { IApiService } from '../../../src/services/api/IApiService';

describe('useMapSummaryData', () => {
  let mockApiService: jest.Mocked<IApiService>;

  const mockMunicipality: MunicipalitiesModel = {
    id: 'mun-1',
    name: 'Test Municipality',
    region: 'Test Region',
    geographicalBoundary: {
      minLatitude: 0,
      maxLatitude: 10,
      minLongitude: 0,
      maxLongitude: 10,
    },
    dataSources: [],
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  };

  const mockMunicipality2: MunicipalitiesModel = {
    id: 'mun-2',
    name: 'Municipality 2',
    region: 'Test Region 2',
    geographicalBoundary: {
      minLatitude: 0,
      maxLatitude: 10,
      minLongitude: 0,
      maxLongitude: 10,
    },
    dataSources: [],
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  };

  const mockDataLayer: DataLayerModel = {
    id: 'dl-1',
    name: 'Test DataLayer',
    owner: 'owner-1',
    dataSource: { id: 'ds-1', name: 'DataSource 1' },
    type: 'BASE',
    configuration: {},
  };

  const mockDataLayer2: DataLayerModel = {
    id: 'dl-2',
    name: 'DataLayer 2',
    owner: 'owner-1',
    dataSource: { id: 'ds-1', name: 'DataSource 1' },
    type: 'BASE',
    configuration: {},
  };

  const mockDataLayer3: DataLayerModel = {
    id: 'dl-3',
    name: 'DataLayer 3',
    owner: 'owner-1',
    dataSource: { id: 'ds-1', name: 'DataSource 1' },
    type: 'BASE',
    configuration: {},
  };

  const mockLayer: MapLayer = {
    id: 'dl-1',
    configuration: {
      key: 'layer-key',
      name: 'Test Layer',
      color: '#FF0000',
      visibility: true,
      type: 'fill',
      opacity: 0.8,
      beforeKey: null,
      interactive: false,
      height: 0,
      unit: 'm',
    },
  };

  const mockPlot: MapPlot = {
    id: 'plot-1',
    configuration: {
      key: 'plot-key',
      name: 'Test Plot',
      visibility: true,
      dataLayerId: 'dl-2',
    },
  };

  const mockPlotModel: PlotsModel = {
    id: 'plot-1',
    name: 'Test Plot',
    owner: 'owner-1',
    associationType: 'LAYER',
    plotType: 'BAR_DIAGRAM',
    configuration: {},
  };

  const mockPlotModel2: PlotsModel = {
    id: 'plot-2',
    name: 'Test Plot 2',
    owner: 'owner-2',
    associationType: 'LAYER',
    plotType: 'PIE_CHART',
    configuration: {},
  };

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
    } as unknown as jest.Mocked<IApiService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const setupApiMock = (config: {
    municipalities?: Record<string, MunicipalitiesModel>;
    dataLayers?: Record<string, DataLayerModel>;
    plots?: Record<string, PlotsModel>;
    errorUrls?: string[];
  }) => {
    const { municipalities = {}, dataLayers = {}, plots = {}, errorUrls = [] } = config;

    mockApiService.request.mockImplementation((url: string) => {
      if (errorUrls.includes(url)) {
        return Promise.reject(new Error(`Failed to fetch from ${url}`));
      }

      // Municipalities
      if (url.startsWith('municipalities/')) {
        const id = url.replace('municipalities/', '');
        if (municipalities[id]) {
          return Promise.resolve(municipalities[id]);
        }
      }

      // DataLayers
      if (url.startsWith('dataLayers/') && !url.includes('/plots/')) {
        const id = url.replace('dataLayers/', '');
        if (dataLayers[id]) {
          return Promise.resolve(dataLayers[id]);
        }
      }

      // Plots
      if (url.includes('/plots/')) {
        const plotId = url.split('/plots/')[1];
        if (plots[plotId]) {
          return Promise.resolve(plots[plotId]);
        }
      }

      return Promise.reject(new Error(`Unmocked URL: ${url}`));
    });
  };

  it('should not fetch data when open is false', () => {
    renderHook(() =>
      useMapSummaryData(false, mockApiService, ['mun-1'], [mockLayer], [mockPlot], 'dl-1'),
    );

    expect(mockApiService.request).not.toHaveBeenCalled();
  });

  it('should fetch all data successfully when open is true', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [mockLayer], [], 'dl-1'),
    );

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.municipalityData).toEqual([mockMunicipality]);
    expect(result.current.dataLayersData).toHaveLength(1);
    expect(result.current.layersData).toHaveLength(1);
    expect(result.current.layersData[0].dataLayerName).toBe('Test DataLayer');
    expect(result.current.mapStyleData).toBe('Test DataLayer');
  });

  it('should handle multiple municipalities', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality, 'mun-2': mockMunicipality2 },
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1', 'mun-2'], [mockLayer], [], 'dl-1'),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.municipalityData).toHaveLength(2);
    expect(result.current.municipalityData[0].name).toBe('Test Municipality');
    expect(result.current.municipalityData[1].name).toBe('Municipality 2');
  });

  it('should handle empty municipalities array', async () => {
    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, [], [mockLayer], [], 'dl-1'),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.municipalityData).toEqual([]);
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/dl-1', 'GET');
  });

  it('should handle empty layers array', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [], [], 'dl-1'),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.layersData).toEqual([]);
  });

  it('should handle empty plots array', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [mockLayer], [], 'dl-1'),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.plotsData).toEqual([]);
  });

  it('should handle mapStyle being undefined', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [mockLayer], []),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.mapStyleData).toBe('');
  });

  it('should deduplicate data layer IDs', async () => {
    const layer2: MapLayer = {
      id: 'dl-2',
      configuration: {
        ...mockLayer.configuration,
        name: 'Layer 2',
      },
    };

    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: {
        'dl-1': mockDataLayer,
        'dl-2': { ...mockDataLayer, id: 'dl-2', name: 'Test DataLayer 2' },
      },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [mockLayer, layer2], [], 'dl-1'),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();

    expect(result.current.dataLayersData).toHaveLength(2);

    expect(result.current.layersData).toHaveLength(2);
    expect(result.current.layersData[0].dataLayerName).toBe('Test DataLayer');
    expect(result.current.layersData[1].dataLayerName).toBe('Test DataLayer 2');

    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/dl-1', 'GET');
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/dl-2', 'GET');
  });

  it('should handle API error for municipalities', async () => {
    setupApiMock({
      errorUrls: ['municipalities/mun-1'],
    });

    const { result } = renderHook(() => useMapSummaryData(true, mockApiService, ['mun-1'], [], []));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.message).toContain('Failed to fetch from municipalities/mun-1');
    expect(result.current.municipalityData).toEqual([]);
  });

  it('should handle API error for data layers', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      errorUrls: ['dataLayers/dl-1'],
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [mockLayer], []),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.message).toContain('Failed to fetch from dataLayers/dl-1');
  });

  it('should handle API error for plots', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer, 'dl-2': mockDataLayer2 },
      errorUrls: ['dataLayers/dl-2/plots/plot-1'],
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [mockLayer], [mockPlot]),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.message).toContain(
      'Failed to fetch from dataLayers/dl-2/plots/plot-1',
    );
  });

  it('should handle non-Error thrown objects', async () => {
    mockApiService.request.mockRejectedValue('String error');

    const { result } = renderHook(() => useMapSummaryData(true, mockApiService, ['mun-1'], [], []));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Unknown error');
  });

  it('should reset error state on successful fetch after error', async () => {
    setupApiMock({
      errorUrls: ['municipalities/mun-1'],
    });

    const { result, rerender } = renderHook(
      ({ open }) => useMapSummaryData(open, mockApiService, ['mun-1'], [], []),
      { initialProps: { open: true } },
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();

    rerender({ open: false });

    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
    });

    rerender({ open: true });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
  });

  it('should handle plots with missing dataLayerId', async () => {
    const plotWithoutDataLayerId: MapPlot = {
      id: 'plot-2',
      configuration: {
        key: 'plot-key-2',
        name: 'Plot Without DataLayer',
        visibility: true,
        dataLayerId: '',
      },
    };

    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer },
      plots: { 'plot-2': mockPlotModel },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(
        true,
        mockApiService,
        ['mun-1'],
        [mockLayer],
        [plotWithoutDataLayerId],
        'dl-1',
      ),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.plotsData).toHaveLength(1);
  });

  it('should set Unknown DataLayer name when data layer is not found', async () => {
    const differentDataLayer = { ...mockDataLayer, id: 'different-id', name: 'Different Layer' };

    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'unknown-id': differentDataLayer },
    });

    const layerWithUnknownId: MapLayer = {
      id: 'unknown-id',
      configuration: mockLayer.configuration,
    };

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [layerWithUnknownId], []),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.layersData).toHaveLength(1);
    expect(result.current.layersData[0].dataLayerName).toBe('Unknown DataLayer');
  });

  it('should set Unknown Base Layer when mapStyle data layer is not found', async () => {
    const styleDataLayer: DataLayerModel = {
      ...mockDataLayer,
      id: 'style-1',
      name: '',
    };

    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer, 'style-1': styleDataLayer },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [mockLayer], [], 'style-1'),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.mapStyleData).toBe('Unknown Base Layer');
  });

  it('should refetch data when open changes from false to true', async () => {
    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const { rerender } = renderHook(
      ({ open }) => useMapSummaryData(open, mockApiService, ['mun-1'], [mockLayer], [], 'dl-1'),
      { initialProps: { open: false } },
    );

    expect(mockApiService.request).not.toHaveBeenCalled();

    rerender({ open: true });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalled();
    });
  });

  it('should handle complex plot configuration with multiple plots', async () => {
    const mockPlot2: MapPlot = {
      id: 'plot-2',
      configuration: {
        key: 'plot-key-2',
        name: 'Test Plot 2',
        visibility: true,
        dataLayerId: 'dl-3',
      },
    };

    setupApiMock({
      municipalities: { 'mun-1': mockMunicipality },
      dataLayers: { 'dl-2': mockDataLayer2, 'dl-3': mockDataLayer3 },
      plots: { 'plot-1': mockPlotModel, 'plot-2': mockPlotModel2 },
    });

    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, ['mun-1'], [], [mockPlot, mockPlot2]),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.plotsData).toHaveLength(2);
    expect(result.current.plotsData[0].name).toBe('Test Plot');
    expect(result.current.plotsData[1].name).toBe('Test Plot 2');
    expect(result.current.plotsData[0].dataLayerName).toBe('DataLayer 2');
    expect(result.current.plotsData[1].dataLayerName).toBe('DataLayer 3');
  });
});

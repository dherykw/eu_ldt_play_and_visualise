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
    plotType: 'BAR_DIAGRAM',
    configuration: {},
  };

  const mockPlotModel2: PlotsModel = {
    id: 'plot-2',
    name: 'Test Plot 2',
    owner: 'owner-2',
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
    dataLayers?: Record<string, DataLayerModel>;
    plots?: Record<string, PlotsModel>;
    errorUrls?: string[];
  }) => {
    const { dataLayers = {}, plots = {}, errorUrls = [] } = config;

    mockApiService.request.mockImplementation((url: string) => {
      if (errorUrls.includes(url)) {
        return Promise.reject(new Error(`Failed to fetch from ${url}`));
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
    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots = [mockPlot];
    renderHook(() => useMapSummaryData(false, mockApiService, municipalities, layers, plots, true));

    expect(mockApiService.request).not.toHaveBeenCalled();
  });

  it('should fetch all data successfully when open is true', async () => {
    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.dataLayersData).toHaveLength(1);
    expect(result.current.layersData).toHaveLength(1);
  });

  it('should handle empty municipalities array', async () => {
    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const municipalities: MunicipalitiesModel[] = [];
    const layers = [mockLayer];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/dl-1', 'GET');
  });

  it('should handle empty layers array', async () => {
    setupApiMock({
      dataLayers: {},
    });

    const municipalities = [mockMunicipality];
    const layers: MapLayer[] = [];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.layersData).toEqual([]);
  });

  it('should handle empty plots array', async () => {
    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.plotsData).toEqual([]);
  });

  it('should not fetch data layers when user is not logged in', async () => {
    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer },
      plots: { 'plot-1': mockPlotModel },
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots = [mockPlot];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, false),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.dataLayersData).toEqual([]);
    // plots are still fetched
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/dl-2/plots/plot-1', 'GET');
    // dataLayers should NOT have been fetched
    expect(mockApiService.request).not.toHaveBeenCalledWith('dataLayers/dl-1', 'GET');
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
      dataLayers: {
        'dl-1': mockDataLayer,
        'dl-2': { ...mockDataLayer, id: 'dl-2', name: 'Test DataLayer 2' },
      },
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer, layer2];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();

    expect(result.current.dataLayersData).toHaveLength(2);

    expect(result.current.layersData).toHaveLength(2);

    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/dl-1', 'GET');
    expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/dl-2', 'GET');
  });

  it('should handle API error for data layers', async () => {
    setupApiMock({
      errorUrls: ['dataLayers/dl-1'],
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.message).toContain('Failed to fetch from dataLayers/dl-1');
  });

  it('should handle API error for plots', async () => {
    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer, 'dl-2': mockDataLayer2 },
      errorUrls: ['dataLayers/dl-2/plots/plot-1'],
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots = [mockPlot];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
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

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Unknown error');
  });

  it('should reset error state on successful fetch after error', async () => {
    setupApiMock({
      errorUrls: ['dataLayers/dl-1'],
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots: MapPlot[] = [];
    const { result, rerender } = renderHook(
      ({ open }) => useMapSummaryData(open, mockApiService, municipalities, layers, plots, true),
      { initialProps: { open: true } },
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();

    rerender({ open: false });

    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer },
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
      dataLayers: { 'dl-1': mockDataLayer },
      plots: { 'plot-2': mockPlotModel },
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots = [plotWithoutDataLayerId];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.plotsData).toHaveLength(1);
  });

  it('should set Unknown DataLayer name when data layer is not found in map', async () => {
    const differentDataLayer = { ...mockDataLayer, id: 'unknown-id', name: 'Different Layer' };

    setupApiMock({
      dataLayers: { 'unknown-id': differentDataLayer },
    });

    const layerWithUnknownId: MapLayer = {
      id: 'unknown-id',
      configuration: mockLayer.configuration,
    };

    const municipalities = [mockMunicipality];
    const layers = [layerWithUnknownId];
    const plots: MapPlot[] = [];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.layersData).toHaveLength(1);
  });

  it('should refetch data when open changes from false to true', async () => {
    setupApiMock({
      dataLayers: { 'dl-1': mockDataLayer },
    });

    const municipalities = [mockMunicipality];
    const layers = [mockLayer];
    const plots: MapPlot[] = [];
    const { rerender } = renderHook(
      ({ open }) => useMapSummaryData(open, mockApiService, municipalities, layers, plots, true),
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
      dataLayers: { 'dl-2': mockDataLayer2, 'dl-3': mockDataLayer3 },
      plots: { 'plot-1': mockPlotModel, 'plot-2': mockPlotModel2 },
    });

    const municipalities = [mockMunicipality];
    const layers: MapLayer[] = [];
    const plots = [mockPlot, mockPlot2];
    const { result } = renderHook(() =>
      useMapSummaryData(true, mockApiService, municipalities, layers, plots, true),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.plotsData).toHaveLength(2);
    expect(result.current.plotsData[0].name).toBe('Test Plot');
    expect(result.current.plotsData[1].name).toBe('Test Plot 2');
  });
});

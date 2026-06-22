// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { PlotsModel } from '../../../src/models/plots.model';
import { DataItem } from '../../../src/pages/Plots/utils/shared';
import { IApiService } from '../../../src/services/api/IApiService';
import fetchLayersData from '../../../src/utils/fetchLayersData';
import { fetchAllPlotsData } from '../../../src/utils/fetchPlotsData';

jest.mock('../../../src/utils/fetchLayersData');

const mockedFetchLayersData = fetchLayersData as jest.MockedFunction<typeof fetchLayersData>;

describe('fetchAllPlotsData', () => {
  let mockApiService: jest.Mocked<IApiService>;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn(),
    } as jest.Mocked<IApiService>;

    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Edge cases and validation', () => {
    it('should return empty Map when apiService is not provided', async () => {
      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      const result = await fetchAllPlotsData(null as unknown as IApiService, plots);

      expect(result).toEqual(new Map());
      expect(mockApiService.request).not.toHaveBeenCalled();
    });

    it('should return empty Map when plots array is empty', async () => {
      const result = await fetchAllPlotsData(mockApiService, []);

      expect(result).toEqual(new Map());
      expect(mockApiService.request).not.toHaveBeenCalled();
      expect(mockedFetchLayersData).not.toHaveBeenCalled();
    });

    it('should return empty Map when apiService is undefined', async () => {
      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      const result = await fetchAllPlotsData(undefined as unknown as IApiService, plots);

      expect(result).toEqual(new Map());
    });
  });

  describe('Successful requests', () => {
    it('should fetch and combine plot data for a single plot', async () => {
      const mockLayerData: DataItem[] = [
        { id: 1, value: 100 },
        { id: 2, value: 200 },
      ];

      const mockPlotInfo: PlotsModel = {
        id: 'plot-1',
        name: 'Test Plot',
        plotType: 'BAR_DIAGRAM',
        configuration: { key: 'value' },
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      mockedFetchLayersData.mockResolvedValue({
        data: mockLayerData,
        properties: ['id', 'value'],
        errors: [],
      });

      (mockApiService.request as jest.Mock).mockResolvedValue(mockPlotInfo);

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-1', undefined);
      expect(mockApiService.request).toHaveBeenCalledWith('dataLayers/layer-1/plots/plot-1', 'GET');
      expect(result.size).toBe(1);
      expect(result.get('plot-1')).toEqual({
        plotInfo: mockPlotInfo,
        layerData: mockLayerData,
      });
    });

    it('should fetch and combine plot data for multiple plots with different layers', async () => {
      const mockLayerData1: DataItem[] = [{ id: 1, value: 100 }];
      const mockLayerData2: DataItem[] = [{ id: 2, value: 200 }];

      const mockPlotInfo1: PlotsModel = {
        id: 'plot-1',
        name: 'Test Plot 1',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
      };

      const mockPlotInfo2: PlotsModel = {
        id: 'plot-2',
        name: 'Test Plot 2',
        plotType: 'PIE_CHART',
        configuration: {},
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'key-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'key-2',
            name: 'Plot 2',
            visibility: false,
            dataLayerId: 'layer-2',
          },
        },
      ];

      mockedFetchLayersData
        .mockResolvedValueOnce({
          data: mockLayerData1,
          properties: ['id', 'value'],
          errors: [],
        })
        .mockResolvedValueOnce({
          data: mockLayerData2,
          properties: ['id', 'value'],
          errors: [],
        });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce(mockPlotInfo1)
        .mockResolvedValueOnce(mockPlotInfo2);

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(mockedFetchLayersData).toHaveBeenCalledTimes(2);
      expect(mockApiService.request).toHaveBeenCalledTimes(2);
      expect(result.size).toBe(2);
      expect(result.get('plot-1')).toEqual({
        plotInfo: mockPlotInfo1,
        layerData: mockLayerData1,
      });
      expect(result.get('plot-2')).toEqual({
        plotInfo: mockPlotInfo2,
        layerData: mockLayerData2,
      });
    });

    it('should reuse layer data when multiple plots share the same dataLayerId', async () => {
      const mockLayerData: DataItem[] = [{ id: 1, value: 100 }];

      const mockPlotInfo1: PlotsModel = {
        id: 'plot-1',
        name: 'Test Plot 1',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
      };

      const mockPlotInfo2: PlotsModel = {
        id: 'plot-2',
        name: 'Test Plot 2',
        plotType: 'HISTOGRAM',
        configuration: {},
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'key-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'key-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      mockedFetchLayersData.mockResolvedValue({
        data: mockLayerData,
        properties: ['id', 'value'],
        errors: [],
      });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce(mockPlotInfo1)
        .mockResolvedValueOnce(mockPlotInfo2);

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(mockedFetchLayersData).toHaveBeenCalledTimes(1);
      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-1', undefined);
      expect(mockApiService.request).toHaveBeenCalledTimes(2);
      expect(result.size).toBe(2);
      expect(result.get('plot-1')?.layerData).toBe(mockLayerData);
      expect(result.get('plot-2')?.layerData).toBe(mockLayerData);
    });

    it('should handle null layer data correctly', async () => {
      const mockPlotInfo: PlotsModel = {
        id: 'plot-1',
        name: 'Test Plot',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      mockedFetchLayersData.mockResolvedValue({
        data: null,
        properties: [],
        errors: [],
      });

      (mockApiService.request as jest.Mock).mockResolvedValue(mockPlotInfo);

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(result.size).toBe(1);
      expect(result.get('plot-1')).toEqual({
        plotInfo: mockPlotInfo,
        layerData: null,
      });
    });

    it('should handle empty layer data arrays correctly', async () => {
      const mockPlotInfo: PlotsModel = {
        id: 'plot-1',
        name: 'Test Plot',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      mockedFetchLayersData.mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      (mockApiService.request as jest.Mock).mockResolvedValue(mockPlotInfo);

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(result.size).toBe(1);
      expect(result.get('plot-1')).toEqual({
        plotInfo: mockPlotInfo,
        layerData: [],
      });
    });

    it('should handle all plot types correctly', async () => {
      const mockLayerData: DataItem[] = [{ id: 1, value: 100 }];

      const plotTypes: Array<PlotsModel['plotType']> = [
        'BAR_DIAGRAM',
        'PIE_CHART',
        'HISTOGRAM',
        'SCATTERPLOT',
        'TIME_SERIES_PLOT',
      ];

      const plots = plotTypes.map((_plotType, index) => ({
        id: `plot-${index}`,
        configuration: {
          key: `key-${index}`,
          name: `Plot ${index}`,
          visibility: true,
          dataLayerId: `layer-${index}`,
        },
      }));

      mockedFetchLayersData.mockResolvedValue({
        data: mockLayerData,
        properties: ['id', 'value'],
        errors: [],
      });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce({
          id: 'plot-0',
          name: 'Test Plot 0',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-1',
          name: 'Test Plot 1',
          plotType: 'PIE_CHART',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-2',
          name: 'Test Plot 2',
          plotType: 'HISTOGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-3',
          name: 'Test Plot 3',
          plotType: 'SCATTERPLOT',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-4',
          name: 'Test Plot 4',
          plotType: 'TIME_SERIES_PLOT',
          configuration: {},
        });

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(result.size).toBe(5);
      expect(result.get('plot-0')?.plotInfo.plotType).toBe('BAR_DIAGRAM');
      expect(result.get('plot-1')?.plotInfo.plotType).toBe('PIE_CHART');
      expect(result.get('plot-2')?.plotInfo.plotType).toBe('HISTOGRAM');
      expect(result.get('plot-3')?.plotInfo.plotType).toBe('SCATTERPLOT');
      expect(result.get('plot-4')?.plotInfo.plotType).toBe('TIME_SERIES_PLOT');
    });
  });

  describe('Error handling', () => {
    it('should throw error when fetchLayersData fails', async () => {
      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      const error = new Error('Failed to fetch layer data');
      mockedFetchLayersData.mockRejectedValue(error);

      await expect(fetchAllPlotsData(mockApiService, plots)).rejects.toThrow(
        'Error fetching plots data: Failed to fetch layer data',
      );
    });

    it('should throw error when plot info request fails', async () => {
      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      mockedFetchLayersData.mockResolvedValue({
        data: [],
        properties: [],
        errors: [],
      });

      const error = new Error('Failed to fetch plot info');
      (mockApiService.request as jest.Mock).mockRejectedValue(error);

      await expect(fetchAllPlotsData(mockApiService, plots)).rejects.toThrow(
        'Error fetching plots data: Failed to fetch plot info',
      );
    });

    it('should throw error with "Unknown error" when error is not an Error instance', async () => {
      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'test-key',
            name: 'Test Plot',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      mockedFetchLayersData.mockRejectedValue('String error');

      await expect(fetchAllPlotsData(mockApiService, plots)).rejects.toThrow(
        'Error fetching plots data: Unknown error',
      );
    });

    it('should handle partial failures gracefully when plot info is not found', async () => {
      const mockLayerData: DataItem[] = [{ id: 1, value: 100 }];

      const mockPlotInfo1: PlotsModel = {
        id: 'plot-1',
        name: 'Test Plot 1',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'key-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'key-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      mockedFetchLayersData.mockResolvedValue({
        data: mockLayerData,
        properties: ['id', 'value'],
        errors: [],
      });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce(mockPlotInfo1)
        .mockResolvedValueOnce(undefined);

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(result.size).toBe(1);
      expect(result.get('plot-1')).toBeDefined();
      expect(result.get('plot-2')).toBeUndefined();
    });
  });

  describe('Complex scenarios', () => {
    it('should handle multiple plots with mixed scenarios', async () => {
      const mockLayerData1: DataItem[] = [
        { id: 1, value: 100 },
        { id: 2, value: 200 },
      ];
      const mockLayerData2: DataItem[] = [];

      const mockPlotInfo1: PlotsModel = {
        id: 'plot-1',
        name: 'Plot 1',
        plotType: 'BAR_DIAGRAM',
        configuration: { color: 'blue' },
      };

      const mockPlotInfo2: PlotsModel = {
        id: 'plot-2',
        name: 'Plot 2',
        plotType: 'PIE_CHART',
        configuration: { size: 'large' },
      };

      const mockPlotInfo3: PlotsModel = {
        id: 'plot-3',
        name: 'Plot 3',
        plotType: 'HISTOGRAM',
        configuration: {},
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'key-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'key-2',
            name: 'Plot 2',
            visibility: false,
            dataLayerId: 'layer-1',
          },
        },
        {
          id: 'plot-3',
          configuration: {
            key: 'key-3',
            name: 'Plot 3',
            visibility: true,
            dataLayerId: 'layer-2',
          },
        },
      ];

      mockedFetchLayersData
        .mockResolvedValueOnce({
          data: mockLayerData1,
          properties: ['id', 'value'],
          errors: [],
        })
        .mockResolvedValueOnce({
          data: mockLayerData2,
          properties: [],
          errors: ['Warning: Empty data'],
        });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce(mockPlotInfo1)
        .mockResolvedValueOnce(mockPlotInfo2)
        .mockResolvedValueOnce(mockPlotInfo3);

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(result.size).toBe(3);
      expect(result.get('plot-1')).toEqual({
        plotInfo: mockPlotInfo1,
        layerData: mockLayerData1,
      });
      expect(result.get('plot-2')).toEqual({
        plotInfo: mockPlotInfo2,
        layerData: mockLayerData1,
      });
      expect(result.get('plot-3')).toEqual({
        plotInfo: mockPlotInfo3,
        layerData: mockLayerData2,
      });

      expect(mockedFetchLayersData).toHaveBeenCalledTimes(2);
    });

    it('should handle large number of plots efficiently', async () => {
      const numberOfPlots = 10;
      const mockLayerData: DataItem[] = [{ id: 1, value: 100 }];

      const plots = Array.from({ length: numberOfPlots }, (_, i) => ({
        id: `plot-${i}`,
        configuration: {
          key: `key-${i}`,
          name: `Plot ${i}`,
          visibility: true,
          dataLayerId: `layer-${i}`,
        },
      }));

      mockedFetchLayersData.mockResolvedValue({
        data: mockLayerData,
        properties: ['id', 'value'],
        errors: [],
      });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce({
          id: 'plot-0',
          name: 'Plot 0',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-1',
          name: 'Plot 1',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-2',
          name: 'Plot 2',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-3',
          name: 'Plot 3',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-4',
          name: 'Plot 4',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-5',
          name: 'Plot 5',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-6',
          name: 'Plot 6',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-7',
          name: 'Plot 7',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-8',
          name: 'Plot 8',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-9',
          name: 'Plot 9',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        });

      const result = await fetchAllPlotsData(mockApiService, plots);

      expect(result.size).toBe(numberOfPlots);
      expect(mockedFetchLayersData).toHaveBeenCalledTimes(numberOfPlots);
      expect(mockApiService.request).toHaveBeenCalledTimes(numberOfPlots);
    });
  });

  describe('plotExecutions (batch) support', () => {
    it('should pass executionId to fetchLayersData when plotExecution matches a plot', async () => {
      const mockLayerData = [{ id: 1, value: 100 }];
      const mockPlotInfo = {
        id: 'plot-1',
        name: 'Test Plot',
        plotType: 'BAR_DIAGRAM',
        configuration: {},
      };

      const plots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'key-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      const plotExecutions = [{ plotId: 'plot-1', executionId: 'exec-abc' }];

      mockedFetchLayersData.mockResolvedValue({
        data: mockLayerData,
        properties: ['id', 'value'],
        errors: [],
      });

      (mockApiService.request as jest.Mock).mockResolvedValue(mockPlotInfo);

      await fetchAllPlotsData(mockApiService, plots, plotExecutions);

      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-1', 'exec-abc');
    });

    it('should deduplicate layer requests when two plots share same dataLayerId and executionId', async () => {
      const mockLayerData = [{ id: 1, value: 100 }];

      const plots = [
        {
          id: 'plot-1',
          configuration: { key: 'key-1', name: 'Plot 1', visibility: true, dataLayerId: 'layer-1' },
        },
        {
          id: 'plot-2',
          configuration: { key: 'key-2', name: 'Plot 2', visibility: true, dataLayerId: 'layer-1' },
        },
      ];

      const plotExecutions = [
        { plotId: 'plot-1', executionId: 'exec-xyz' },
        { plotId: 'plot-2', executionId: 'exec-xyz' },
      ];

      mockedFetchLayersData.mockResolvedValue({
        data: mockLayerData,
        properties: ['id', 'value'],
        errors: [],
      });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce({
          id: 'plot-1',
          name: 'Plot 1',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-2',
          name: 'Plot 2',
          plotType: 'PIE_CHART',
          configuration: {},
        });

      const result = await fetchAllPlotsData(mockApiService, plots, plotExecutions);

      expect(mockedFetchLayersData).toHaveBeenCalledTimes(1);
      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-1', 'exec-xyz');
      expect(result.size).toBe(2);
    });

    it('should fetch separately when two plots share same dataLayerId but have different executionIds', async () => {
      const plots = [
        {
          id: 'plot-1',
          configuration: { key: 'key-1', name: 'Plot 1', visibility: true, dataLayerId: 'layer-1' },
        },
        {
          id: 'plot-2',
          configuration: { key: 'key-2', name: 'Plot 2', visibility: true, dataLayerId: 'layer-1' },
        },
      ];

      const plotExecutions = [
        { plotId: 'plot-1', executionId: 'exec-1' },
        { plotId: 'plot-2', executionId: 'exec-2' },
      ];

      mockedFetchLayersData
        .mockResolvedValueOnce({ data: [{ id: 1 }], properties: [], errors: [] })
        .mockResolvedValueOnce({ data: [{ id: 2 }], properties: [], errors: [] });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce({
          id: 'plot-1',
          name: 'Plot 1',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-2',
          name: 'Plot 2',
          plotType: 'PIE_CHART',
          configuration: {},
        });

      await fetchAllPlotsData(mockApiService, plots, plotExecutions);

      expect(mockedFetchLayersData).toHaveBeenCalledTimes(2);
      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-1', 'exec-1');
      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-1', 'exec-2');
    });

    it('should pass undefined executionId for plots without a matching plotExecution', async () => {
      const plots = [
        {
          id: 'plot-1',
          configuration: { key: 'key-1', name: 'Plot 1', visibility: true, dataLayerId: 'layer-1' },
        },
        {
          id: 'plot-2',
          configuration: { key: 'key-2', name: 'Plot 2', visibility: true, dataLayerId: 'layer-2' },
        },
      ];

      const plotExecutions = [{ plotId: 'plot-1', executionId: 'exec-1' }];

      mockedFetchLayersData
        .mockResolvedValueOnce({ data: [{ id: 1 }], properties: [], errors: [] })
        .mockResolvedValueOnce({ data: [{ id: 2 }], properties: [], errors: [] });

      (mockApiService.request as jest.Mock)
        .mockResolvedValueOnce({
          id: 'plot-1',
          name: 'Plot 1',
          plotType: 'BAR_DIAGRAM',
          configuration: {},
        })
        .mockResolvedValueOnce({
          id: 'plot-2',
          name: 'Plot 2',
          plotType: 'PIE_CHART',
          configuration: {},
        });

      await fetchAllPlotsData(mockApiService, plots, plotExecutions);

      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-1', 'exec-1');
      expect(mockedFetchLayersData).toHaveBeenCalledWith(mockApiService, 'layer-2', undefined);
    });
  });
});

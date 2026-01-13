// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataSource } from '../../../../src/models/dataSource.model';
import {
  analyzeDataSourcesDependencies,
  cascadeDeleteDataSource,
} from '../../../../src/services/deleteDependencies/deleteDataSource.service';
import { processDeleteDataLayerDependencies } from '../../../../src/services/deleteDependencies/deleteDependencies.service';
import {
  fetchMapsByPlots,
  fetchMapsByStyleUrl,
} from '../../../../src/services/deleteDependencies/helpers/fetchMaps';
import {
  DeleteActions,
  IDataSourceDependenciesResponse,
} from '../../../../src/types/deleteDependencies.types';
import {
  indexMapsByStyleUrl,
  mergeAdditionalMaps,
} from '../../../../src/utils/deleteDependencies/mapIndexers';
import { processDataSourceDependencies } from '../../../../src/utils/deleteDependencies/processDependencieshelper';

vi.mock('../../../../src/models/dataSource.model');
vi.mock(
  '../../../../src/services/deleteDependencies/deleteDependencies.service'
);
vi.mock('../../../../src/services/deleteDependencies/helpers/fetchMaps');
vi.mock('../../../../src/utils/deleteDependencies/mapIndexers');
vi.mock('../../../../src/utils/deleteDependencies/processDependencieshelper');

describe('deleteDataSource.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('analyzeDataSourcesDependencies', () => {
    it('should throw error when dataSourceId is not provided', async () => {
      await expect(analyzeDataSourcesDependencies('')).rejects.toThrow(
        'dataSourceId is required'
      );
    });

    it('should throw error when dataSourceId is null', async () => {
      await expect(analyzeDataSourcesDependencies(null as any)).rejects.toThrow(
        'dataSourceId is required'
      );
    });

    it('should return null when dataSource is not found', async () => {
      const dataSourceId = 'non-existent-id';
      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(null);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeNull();
      expect(DataSource.findByPk).toHaveBeenCalledWith(
        dataSourceId,
        expect.objectContaining({
          include: expect.any(Array),
        })
      );
    });

    it('should fetch dataSource with relations and return processed dependencies', async () => {
      const dataSourceId = 'test-id';
      const mockDataSource = {
        id: dataSourceId,
        name: 'Test DataSource',
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          name: 'Test DataSource',
          DataLayers: [],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([]);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'Test DataSource',
          DataLayers: [],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(result?.DataSource.id).toBe(dataSourceId);
      expect(DataSource.findByPk).toHaveBeenCalledWith(
        dataSourceId,
        expect.any(Object)
      );
      expect(processDataSourceDependencies).toHaveBeenCalled();
    });

    it('should merge maps by style url when they exist', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              Plots: [],
              Maps: [],
            },
          ],
        }),
      };

      const mockMapByStyleUrl = {
        toJSON: vi.fn().mockReturnValue({
          id: 'map-1',
          name: 'Map from Style URL',
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([
        mockMapByStyleUrl as any,
      ]);
      vi.mocked(indexMapsByStyleUrl).mockReturnValueOnce(
        new Map([
          [
            'style-url-1',
            [
              {
                id: 'map-1',
                name: 'Map from Style URL',
                actions: DeleteActions.REMOVE,
                style_url: 'url',
                created_at: new Date(),
                updated_at: new Date(),
              },
            ],
          ],
        ]) as unknown as Map<string, any[]>
      );
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'DataSource',
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              type: 'vector',
              datasource_id: dataSourceId,
              created_at: new Date(),
              updated_at: new Date(),
              Maps: [
                {
                  id: 'map-1',
                  name: 'Map from Style URL',
                  actions: 'remove',
                  style_url: 'url',
                  created_at: new Date(),
                  updated_at: new Date(),
                },
              ],
              actions: 'remove',
            },
          ],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      await analyzeDataSourcesDependencies(dataSourceId);

      expect(fetchMapsByStyleUrl).toHaveBeenCalledWith([dataLayerId]);
      expect(indexMapsByStyleUrl).toHaveBeenCalledWith([mockMapByStyleUrl]);
      expect(mergeAdditionalMaps).toHaveBeenCalled();
    });

    it('should merge maps by plots when they exist', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';
      const plotId = 'plot-1';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayerId,
              Plots: [
                {
                  id: plotId,
                  name: 'Plot 1',
                },
              ],
              Maps: [],
            },
          ],
        }),
      };

      const mockMapByPlot = {
        toJSON: vi.fn().mockReturnValue({
          id: 'map-2',
          name: 'Map from Plot',
          Plots: [{ id: plotId }],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([]);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([mockMapByPlot as any]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'DataSource',
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              type: 'vector',
              datasource_id: dataSourceId,
              created_at: new Date(),
              updated_at: new Date(),
              Maps: [
                {
                  id: 'map-2',
                  name: 'Map from Plot',
                  actions: 'remove',
                  style_url: 'url',
                  created_at: new Date(),
                  updated_at: new Date(),
                },
              ],
              actions: 'remove',
            },
          ],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      await analyzeDataSourcesDependencies(dataSourceId);

      expect(fetchMapsByPlots).toHaveBeenCalledWith([plotId]);
    });

    it('should not duplicate maps when merging', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';
      const plotId = 'plot-1';
      const mapId = 'map-1';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayerId,
              Plots: [{ id: plotId }],
              Maps: [
                {
                  id: mapId,
                  name: 'Existing Map',
                },
              ],
            },
          ],
        }),
      };

      const mockMapByPlot = {
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Existing Map',
          Plots: [{ id: plotId }],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([]);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([mockMapByPlot as any]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'DataSource',
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              type: 'vector',
              datasource_id: dataSourceId,
              created_at: new Date(),
              updated_at: new Date(),
              Maps: [
                {
                  id: mapId,
                  name: 'Existing Map',
                  actions: 'remove',
                  style_url: 'url',
                  created_at: new Date(),
                  updated_at: new Date(),
                },
              ],
              actions: 'remove',
            },
          ],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result?.DataSource.DataLayers?.[0]?.Maps).toHaveLength(1);
    });

    it('should only add maps with plots from the data layer', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';
      const plotId = 'plot-1';
      const otherPlotId = 'plot-2';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayerId,
              Plots: [{ id: plotId }],
              Maps: [],
            },
          ],
        }),
      };

      const mockMapByPlot = {
        toJSON: vi.fn().mockReturnValue({
          id: 'map-1',
          name: 'Map with other plot',
          Plots: [{ id: otherPlotId }],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([]);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([mockMapByPlot as any]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'DataSource',
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              type: 'vector',
              datasource_id: dataSourceId,
              created_at: new Date(),
              updated_at: new Date(),
              Maps: [],
              actions: 'remove',
            },
          ],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result?.DataSource.DataLayers?.[0]?.Maps).toHaveLength(0);
    });

    it('should handle dataSource with no DataLayers', async () => {
      const dataSourceId = 'test-id';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: undefined,
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([]);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'DataSource',
          DataLayers: undefined,
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result?.DataSource.DataLayers).toBeUndefined();
      expect(fetchMapsByStyleUrl).toHaveBeenCalledWith([]);
      expect(fetchMapsByPlots).toHaveBeenCalledWith([]);
    });

    it('should handle dataSource with DataLayers without Plots', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              Plots: undefined,
              Maps: [],
            },
          ],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([]);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'DataSource',
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              type: 'vector',
              datasource_id: dataSourceId,
              created_at: new Date(),
              updated_at: new Date(),
              Plots: undefined,
              actions: 'remove',
            },
          ],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(fetchMapsByPlots).toHaveBeenCalledWith([]);
    });

    it('should handle dataSource with multiple DataLayers and multiple Plots', async () => {
      const dataSourceId = 'test-id';
      const dataLayer1Id = 'layer-1';
      const dataLayer2Id = 'layer-2';
      const plot1Id = 'plot-1';
      const plot2Id = 'plot-2';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayer1Id,
              name: 'Layer 1',
              Plots: [{ id: plot1Id }, { id: plot2Id }],
              Maps: [],
            },
            {
              id: dataLayer2Id,
              name: 'Layer 2',
              Plots: [{ id: plot2Id }],
              Maps: [],
            },
          ],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([]);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([]);
      vi.mocked(processDataSourceDependencies).mockReturnValueOnce({
        DataSource: {
          id: dataSourceId,
          name: 'DataSource',
          DataLayers: [
            {
              id: dataLayer1Id,
              name: 'Layer 1',
              type: 'vector',
              datasource_id: dataSourceId,
              created_at: new Date(),
              updated_at: new Date(),
              Plots: [{ id: plot1Id }, { id: plot2Id }],
              Maps: [],
              actions: 'remove',
            },
            {
              id: dataLayer2Id,
              name: 'Layer 2',
              type: 'vector',
              datasource_id: dataSourceId,
              created_at: new Date(),
              updated_at: new Date(),
              Plots: [{ id: plot2Id }],
              Maps: [],
              actions: 'remove',
            },
          ],
          actions: 'remove',
          created_at: new Date(),
          updated_at: new Date(),
        },
      } as unknown as IDataSourceDependenciesResponse);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(fetchMapsByPlots).toHaveBeenCalledWith([
        plot1Id,
        plot2Id,
        plot2Id,
      ]);
      expect(result?.DataSource.DataLayers).toHaveLength(2);
    });
  });

  describe('cascadeDeleteDataSource', () => {
    it('should call processDeleteDataLayerDependencies for each DataLayer', async () => {
      const userId = 'user-123';
      const mockTransaction = {};
      const dataSourceDependencies = {
        DataSource: {
          id: 'ds-1',
          name: 'DataSource',
          created_at: new Date(),
          updated_at: new Date(),
          actions: 'remove',
          DataLayers: [
            {
              id: 'layer-1',
              name: 'Layer 1',
              type: 'vector',
              datasource_id: 'ds-1',
              created_at: new Date(),
              updated_at: new Date(),
              actions: 'remove',
            },
            {
              id: 'layer-2',
              name: 'Layer 2',
              type: 'vector',
              datasource_id: 'ds-1',
              created_at: new Date(),
              updated_at: new Date(),
              actions: 'remove',
            },
          ],
        },
      };

      vi.mocked(processDeleteDataLayerDependencies).mockResolvedValueOnce(
        undefined
      );
      vi.mocked(processDeleteDataLayerDependencies).mockResolvedValueOnce(
        undefined
      );

      await cascadeDeleteDataSource(
        dataSourceDependencies as IDataSourceDependenciesResponse,
        userId,
        mockTransaction
      );

      expect(processDeleteDataLayerDependencies).toHaveBeenCalledTimes(2);
      expect(processDeleteDataLayerDependencies).toHaveBeenNthCalledWith(
        1,
        dataSourceDependencies.DataSource.DataLayers[0],
        userId,
        mockTransaction
      );
      expect(processDeleteDataLayerDependencies).toHaveBeenNthCalledWith(
        2,
        dataSourceDependencies.DataSource.DataLayers[1],
        userId,
        mockTransaction
      );
    });

    it('should handle empty DataLayers', async () => {
      const userId = 'user-123';
      const mockTransaction = {};
      const dataSourceDependencies = {
        DataSource: {
          id: 'ds-1',
          name: 'DataSource',
          created_at: new Date(),
          updated_at: new Date(),
          actions: 'remove',
          DataLayers: [],
        },
      };

      await cascadeDeleteDataSource(
        dataSourceDependencies as IDataSourceDependenciesResponse,
        userId,
        mockTransaction
      );

      expect(processDeleteDataLayerDependencies).not.toHaveBeenCalled();
    });

    it('should handle undefined DataLayers', async () => {
      const userId = 'user-123';
      const mockTransaction = {};
      const dataSourceDependencies = {
        DataSource: {
          id: 'ds-1',
          name: 'DataSource',
          created_at: new Date(),
          updated_at: new Date(),
          actions: 'remove',
          DataLayers: undefined,
        },
      };

      await cascadeDeleteDataSource(
        dataSourceDependencies as IDataSourceDependenciesResponse,
        userId,
        mockTransaction
      );

      expect(processDeleteDataLayerDependencies).not.toHaveBeenCalled();
    });

    it('should propagate errors from processDeleteDataLayerDependencies', async () => {
      const userId = 'user-123';
      const mockTransaction = {};
      const dataSourceDependencies = {
        DataSource: {
          id: 'ds-1',
          name: 'DataSource',
          created_at: new Date(),
          updated_at: new Date(),
          actions: 'remove',
          DataLayers: [
            {
              id: 'layer-1',
              name: 'Layer 1',
              type: 'vector',
              datasource_id: 'ds-1',
              created_at: new Date(),
              updated_at: new Date(),
              actions: 'remove',
            },
          ],
        },
      };

      const error = new Error('Delete failed');
      vi.mocked(processDeleteDataLayerDependencies).mockRejectedValueOnce(
        error
      );

      await expect(
        cascadeDeleteDataSource(
          dataSourceDependencies as IDataSourceDependenciesResponse,
          userId,
          mockTransaction
        )
      ).rejects.toThrow('Delete failed');
    });
  });
});

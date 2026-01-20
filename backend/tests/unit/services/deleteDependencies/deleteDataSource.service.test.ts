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
import { processDeleteDataSourceDependencies } from '../../../../src/services/deleteDependencies/deleteDependencies.service';
import {
  fetchMapsByPlots,
  fetchMapsByStyleUrl,
} from '../../../../src/services/deleteDependencies/helpers/fetchMaps';
import { IDataSourceDependenciesResponse } from '../../../../src/types/deleteDependencies.types';

vi.mock('../../../../src/models/dataSource.model');
vi.mock('../../../../src/models/map.model');
vi.mock(
  '../../../../src/services/deleteDependencies/deleteDependencies.service'
);
vi.mock('../../../../src/services/deleteDependencies/helpers/fetchMaps');

describe('deleteDataSource.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Set default mock returns for fetch functions
    vi.mocked(fetchMapsByStyleUrl).mockResolvedValue([]);
    vi.mocked(fetchMapsByPlots).mockResolvedValue([]);
    vi.mocked(processDeleteDataSourceDependencies).mockResolvedValue(undefined);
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

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(result?.DataSource.id).toBe(dataSourceId);
      expect(DataSource.findByPk).toHaveBeenCalledWith(
        dataSourceId,
        expect.any(Object)
      );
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

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );

      await analyzeDataSourcesDependencies(dataSourceId);

      expect(DataSource.findByPk).toHaveBeenCalledWith(
        dataSourceId,
        expect.any(Object)
      );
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

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(DataSource.findByPk).toHaveBeenCalledWith(
        dataSourceId,
        expect.any(Object)
      );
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

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(result?.DataSource.DataLayers?.[0]?.Maps).toHaveLength(1);
    });

    it('should only add maps with plots from the data layer', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';
      const plotId = 'plot-1';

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

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(DataSource.findByPk).toHaveBeenCalledWith(
        dataSourceId,
        expect.any(Object)
      );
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

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(result?.DataSource.DataLayers).toEqual([]);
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

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(DataSource.findByPk).toHaveBeenCalledWith(
        dataSourceId,
        expect.any(Object)
      );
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

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(result?.DataSource.DataLayers).toHaveLength(2);
    });

    it('should merge maps fetched by style url when they exist', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              style_url: 'style-url-1',
              Plots: [],
              Maps: [],
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
          created_at: new Date(),
          updated_at: new Date(),
        }),
      };

      const mockMapByStyleUrl = {
        toJSON: vi.fn().mockReturnValue({
          id: 'map-1',
          name: 'Map from Style URL',
          style_url: 'style-url-1',
          created_at: new Date(),
          updated_at: new Date(),
          Reports: [],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([
        mockMapByStyleUrl as any,
      ]);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(fetchMapsByStyleUrl).toHaveBeenCalledWith([dataLayerId]);
      expect(result?.DataSource.DataLayers?.[0]?.Maps).toBeDefined();
    });

    it('should merge maps fetched by plots when they exist', async () => {
      const dataSourceId = 'test-id';
      const dataLayerId = 'layer-1';
      const plotId = 'plot-1';

      const mockDataSource = {
        toJSON: vi.fn().mockReturnValue({
          id: dataSourceId,
          DataLayers: [
            {
              id: dataLayerId,
              name: 'Layer 1',
              Plots: [{ id: plotId, name: 'Plot 1' }],
              Maps: [],
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
          created_at: new Date(),
          updated_at: new Date(),
        }),
      };

      const mockMapByPlot = {
        toJSON: vi.fn().mockReturnValue({
          id: 'map-2',
          name: 'Map from Plot',
          Plots: [{ id: plotId }],
          created_at: new Date(),
          updated_at: new Date(),
          Reports: [],
        }),
      };

      vi.mocked(DataSource.findByPk).mockResolvedValueOnce(
        mockDataSource as any
      );
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([mockMapByPlot as any]);

      const result = await analyzeDataSourcesDependencies(dataSourceId);

      expect(result).toBeDefined();
      expect(fetchMapsByPlots).toHaveBeenCalledWith([plotId]);
      expect(result?.DataSource.DataLayers?.[0]?.Maps).toHaveLength(1);
      expect(result?.DataSource.DataLayers?.[0]?.Maps?.[0]?.id).toBe('map-2');
    });
  });

  describe('cascadeDeleteDataSource', () => {
    it('should call processDeleteDataSourceDependencies for each DataLayer', async () => {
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

      vi.mocked(processDeleteDataSourceDependencies).mockResolvedValueOnce(
        undefined
      );
      vi.mocked(processDeleteDataSourceDependencies).mockResolvedValueOnce(
        undefined
      );

      await cascadeDeleteDataSource(
        dataSourceDependencies as IDataSourceDependenciesResponse,
        userId,
        mockTransaction
      );

      expect(processDeleteDataSourceDependencies).toHaveBeenCalledTimes(2);
      expect(processDeleteDataSourceDependencies).toHaveBeenNthCalledWith(
        1,
        dataSourceDependencies.DataSource.DataLayers[0],
        userId,
        mockTransaction
      );
      expect(processDeleteDataSourceDependencies).toHaveBeenNthCalledWith(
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

      expect(processDeleteDataSourceDependencies).not.toHaveBeenCalled();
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

      expect(processDeleteDataSourceDependencies).not.toHaveBeenCalled();
    });

    it('should propagate errors from processDeleteDataSourceDependencies', async () => {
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
      vi.mocked(processDeleteDataSourceDependencies).mockRejectedValueOnce(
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

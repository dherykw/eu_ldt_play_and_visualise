// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../../src/models/dataLayer.model';
import {
  analyzeDataLayerDependencies,
  cascadeDeleteDataLayer,
} from '../../../../src/services/deleteDependencies/deleteDataLayer.service';
import { processDeleteDataLayerDependencies } from '../../../../src/services/deleteDependencies/deleteDependencies.service';
import {
  fetchMapsByPlots,
  fetchMapsByStyleUrl,
} from '../../../../src/services/deleteDependencies/helpers/fetchMaps';
import {
  DeleteActions,
  IDataLayer,
} from '../../../../src/types/deleteDependencies.types';

vi.mock('../../../../src/models/dataLayer.model');
vi.mock('../../../../src/models/plot.model');
vi.mock('../../../../src/models/map.model');
vi.mock(
  '../../../../src/services/deleteDependencies/deleteDependencies.service'
);
vi.mock('../../../../src/services/deleteDependencies/helpers/fetchMaps');

describe('deleteDataLayer.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Set default mock returns for fetch functions
    vi.mocked(fetchMapsByStyleUrl).mockResolvedValue([]);
    vi.mocked(fetchMapsByPlots).mockResolvedValue([]);
    vi.mocked(processDeleteDataLayerDependencies).mockResolvedValue(undefined);
  });

  describe('analyzeDataLayerDependencies', () => {
    it('should throw error when dataLayerId is not provided', async () => {
      await expect(analyzeDataLayerDependencies('')).rejects.toThrow(
        'dataLayerId is required'
      );
    });

    it('should throw error when dataLayerId is null', async () => {
      await expect(analyzeDataLayerDependencies(null as any)).rejects.toThrow(
        'dataLayerId is required'
      );
    });

    it('should return null when dataLayer is not found', async () => {
      const dataLayerId = 'non-existent-id';
      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(null);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result).toBeNull();
      expect(DataLayer.findByPk).toHaveBeenCalledWith(
        dataLayerId,
        expect.objectContaining({
          include: expect.any(Array),
        })
      );
    });

    it('should fetch dataLayer with relations and return processed dependencies', async () => {
      const dataLayerId = 'test-layer-id';
      const mockDataLayer = {
        id: dataLayerId,
        name: 'Test DataLayer',
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test DataLayer',
          Maps: [],
          Plots: [],
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result).toBeDefined();
      expect(result?.DataLayer.id).toBe(dataLayerId);
      expect(result?.DataLayer.name).toBe('Test DataLayer');
      expect(DataLayer.findByPk).toHaveBeenCalledWith(
        dataLayerId,
        expect.any(Object)
      );
    });

    it('should merge maps by style url when they exist', async () => {
      const dataLayerId = 'test-layer-id';
      const mapId = 'map-1';

      const mockDataLayer = {
        id: dataLayerId,
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test Layer',
          datasource_id: 'source-1',
          type: 'geojson',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [],
          Plots: [],
        }),
      };

      const mockMapFromStyleUrl = {
        id: mapId,
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Map from StyleUrl',
          style_url: dataLayerId,
          created_at: new Date(),
          updated_at: new Date(),
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);
      vi.mocked(fetchMapsByStyleUrl).mockResolvedValueOnce([
        mockMapFromStyleUrl as any,
      ]);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result?.DataLayer.Maps).toHaveLength(1);
      expect(result?.DataLayer.Maps?.[0]?.id).toBe(mapId);
      expect(fetchMapsByStyleUrl).toHaveBeenCalledWith([dataLayerId]);
    });

    it('should merge maps by plots when they exist', async () => {
      const dataLayerId = 'test-layer-id';
      const plotId = 'plot-1';
      const mapId = 'map-2';

      const mockDataLayer = {
        id: dataLayerId,
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test Layer',
          datasource_id: 'source-1',
          type: 'geojson',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [],
          Plots: [
            {
              id: plotId,
              name: 'Plot 1',
              plot_type: 'polygon',
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
      };

      const mockMapFromPlot = {
        id: mapId,
        toJSON: vi.fn().mockReturnValue({
          id: mapId,
          name: 'Map from Plot',
          style_url: 'other-layer',
          created_at: new Date(),
          updated_at: new Date(),
          Plots: [
            {
              id: plotId,
              name: 'Plot 1',
              plot_type: 'polygon',
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([
        mockMapFromPlot as any,
      ]);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result?.DataLayer.Maps).toHaveLength(1);
      expect(result?.DataLayer.Maps?.[0]?.id).toBe(mapId);
      expect(fetchMapsByPlots).toHaveBeenCalledWith([plotId]);
    });

    it('should not duplicate maps when merging from both style url and plots', async () => {
      const dataLayerId = 'test-layer-id';
      const plotId = 'plot-1';
      const mapId = 'map-1';

      const mockDataLayer = {
        id: dataLayerId,
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test Layer',
          datasource_id: 'source-1',
          type: 'geojson',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [
            {
              id: mapId,
              name: 'Existing Map',
              style_url: dataLayerId,
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
          Plots: [
            {
              id: plotId,
              name: 'Plot 1',
              plot_type: 'polygon',
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result?.DataLayer.Maps).toHaveLength(1);
      expect(result?.DataLayer.Maps?.[0]?.id).toBe(mapId);
    });

    it('should only add maps with plots from the data layer', async () => {
      const dataLayerId = 'test-layer-id';
      const plotId = 'plot-1';
      const otherPlotId = 'plot-2';
      const mapWithDataLayerPlot = 'map-1';
      const mapWithoutDataLayerPlot = 'map-2';

      const mockDataLayer = {
        id: dataLayerId,
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test Layer',
          datasource_id: 'source-1',
          type: 'geojson',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [],
          Plots: [
            {
              id: plotId,
              name: 'Plot 1',
              plot_type: 'polygon',
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
      };

      const mockMapWithDataLayerPlot = {
        id: mapWithDataLayerPlot,
        toJSON: vi.fn().mockReturnValue({
          id: mapWithDataLayerPlot,
          name: 'Map with DataLayer Plot',
          style_url: 'other-layer',
          created_at: new Date(),
          updated_at: new Date(),
          Plots: [
            {
              id: plotId,
              name: 'Plot 1',
              plot_type: 'polygon',
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
      };

      const mockMapWithoutDataLayerPlot = {
        id: mapWithoutDataLayerPlot,
        toJSON: vi.fn().mockReturnValue({
          id: mapWithoutDataLayerPlot,
          name: 'Map without DataLayer Plot',
          style_url: 'other-layer',
          created_at: new Date(),
          updated_at: new Date(),
          Plots: [
            {
              id: otherPlotId,
              name: 'Plot 2',
              plot_type: 'polygon',
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);
      vi.mocked(fetchMapsByPlots).mockResolvedValueOnce([
        mockMapWithDataLayerPlot as any,
        mockMapWithoutDataLayerPlot as any,
      ]);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result?.DataLayer.Maps).toHaveLength(1);
      expect(result?.DataLayer.Maps?.[0]?.id).toBe(mapWithDataLayerPlot);
    });

    it('should handle dataLayer with no maps and no plots', async () => {
      const dataLayerId = 'test-layer-id';

      const mockDataLayer = {
        id: dataLayerId,
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test Layer',
          datasource_id: 'source-1',
          type: 'geojson',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [],
          Plots: [],
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result?.DataLayer).toBeDefined();
      expect(result?.DataLayer.Maps).toHaveLength(0);
    });

    it('should return response with correct structure', async () => {
      const dataLayerId = 'test-layer-id';

      const mockDataLayer = {
        id: dataLayerId,
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test Layer',
          datasource_id: 'source-1',
          type: 'geojson',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [],
          Plots: [],
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      expect(result).toHaveProperty('DataLayer');
      expect(result?.DataLayer).toHaveProperty('id');
      expect(result?.DataLayer).toHaveProperty('name');
      expect(result?.DataLayer).toHaveProperty('Maps');
    });

    it('should call processDataLayerDependencies to process the data (pure function not mocked)', async () => {
      const dataLayerId = 'test-layer-id';
      const mapId = 'map-1';

      const mockDataLayer = {
        id: dataLayerId,
        toJSON: vi.fn().mockReturnValue({
          id: dataLayerId,
          name: 'Test Layer',
          datasource_id: 'source-1',
          type: 'geojson',
          created_at: new Date(),
          updated_at: new Date(),
          Maps: [
            {
              id: mapId,
              name: 'Map 1',
              style_url: dataLayerId,
              created_at: new Date(),
              updated_at: new Date(),
              Plots: [],
            },
          ],
          Plots: [],
        }),
      };

      vi.mocked(DataLayer.findByPk).mockResolvedValueOnce(mockDataLayer as any);

      const result = await analyzeDataLayerDependencies(dataLayerId);

      // Verify that the pure function was properly applied (checking for the 'actions' field)
      expect(result?.DataLayer.Maps?.[0]).toHaveProperty('actions');
      expect(result?.DataLayer.Maps?.[0]?.actions).toBe('remove');
    });
  });

  describe('cascadeDeleteDataLayer', () => {
    it('should call processDeleteDataLayerDependencies with correct parameters', async () => {
      const dataLayerId = 'test-layer-id';
      const userId = 'user-123';
      const transaction = {};

      const dataLayer: IDataLayer = {
        id: dataLayerId,
        name: 'Test Layer',
        datasource_id: 'source-1',
        type: 'geojson',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      await cascadeDeleteDataLayer(dataLayer, userId, transaction);

      expect(processDeleteDataLayerDependencies).toHaveBeenCalledWith(
        dataLayer,
        userId,
        transaction
      );
    });

    it('should pass dataLayer with maps to processDeleteDataLayerDependencies', async () => {
      const dataLayerId = 'test-layer-id';
      const userId = 'user-123';
      const transaction = {};

      const dataLayer: IDataLayer = {
        id: dataLayerId,
        name: 'Test Layer',
        datasource_id: 'source-1',
        type: 'geojson',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-1',
            name: 'Map 1',
            actions: DeleteActions.REMOVE,
            style_url: 'test-layer-id',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        Plots: [],
      };

      await cascadeDeleteDataLayer(dataLayer, userId, transaction);

      expect(processDeleteDataLayerDependencies).toHaveBeenCalledWith(
        expect.objectContaining({
          id: dataLayerId,
          Maps: expect.arrayContaining([
            expect.objectContaining({
              id: 'map-1',
            }),
          ]),
        }),
        userId,
        transaction
      );
    });

    it('should pass dataLayer with plots to processDeleteDataLayerDependencies', async () => {
      const dataLayerId = 'test-layer-id';
      const userId = 'user-123';
      const transaction = {};

      const dataLayer: IDataLayer = {
        id: dataLayerId,
        name: 'Test Layer',
        datasource_id: 'source-1',
        type: 'geojson',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [
          {
            id: 'plot-1',
            name: 'Plot 1',
            plot_type: 'polygon',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      };

      await cascadeDeleteDataLayer(dataLayer, userId, transaction);

      expect(processDeleteDataLayerDependencies).toHaveBeenCalledWith(
        expect.objectContaining({
          id: dataLayerId,
          Plots: expect.arrayContaining([
            expect.objectContaining({
              id: 'plot-1',
            }),
          ]),
        }),
        userId,
        transaction
      );
    });

    it('should handle empty dependencies', async () => {
      const dataLayerId = 'test-layer-id';
      const userId = 'user-123';
      const transaction = {};

      const dataLayer: IDataLayer = {
        id: dataLayerId,
        name: 'Test Layer',
        datasource_id: 'source-1',
        type: 'geojson',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      await cascadeDeleteDataLayer(dataLayer, userId, transaction);

      expect(processDeleteDataLayerDependencies).toHaveBeenCalledWith(
        dataLayer,
        userId,
        transaction
      );
    });

    it('should resolve successfully', async () => {
      const dataLayerId = 'test-layer-id';
      const userId = 'user-123';
      const transaction = {};

      const dataLayer: IDataLayer = {
        id: dataLayerId,
        name: 'Test Layer',
        datasource_id: 'source-1',
        type: 'geojson',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      await expect(
        cascadeDeleteDataLayer(dataLayer, userId, transaction)
      ).resolves.toBeUndefined();
    });
  });
});

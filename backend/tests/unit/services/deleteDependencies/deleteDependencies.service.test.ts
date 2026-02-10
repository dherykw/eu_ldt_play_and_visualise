// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteDataLayerService } from '../../../../src/services/dataLayer.service';
import {
  processDataLayerMaps,
  processDeleteDataLayerDependencies,
  processDeleteDataSourceDependencies,
  processDeleteMapDependencies,
  processDeleteMunicipalityDependencies,
} from '../../../../src/services/deleteDependencies/deleteDependencies.service';
import {
  deleteMapService,
  dissasociateMapDataLayerService,
  dissasociateMapMunicipalityService,
  dissasociateMapPlotService,
} from '../../../../src/services/map.service';
import { deletePlotService } from '../../../../src/services/plot.service';
import {
  deleteReportService,
  getReportByIdService,
  updateReportService,
} from '../../../../src/services/report.service';
import {
  DeleteActions,
  IDataLayer,
  IMap,
  MapWithActions,
} from '../../../../src/types/deleteDependencies.types';

vi.mock('../../../../src/services/dataLayer.service', () => ({
  deleteDataLayerService: vi.fn(),
}));

vi.mock('../../../../src/services/map.service', () => ({
  deleteMapService: vi.fn(),
  dissasociateMapDataLayerService: vi.fn(),
  dissasociateMapPlotService: vi.fn(),
  dissasociateMapMunicipalityService: vi.fn(),
}));

vi.mock('../../../../src/services/plot.service', () => ({
  deletePlotService: vi.fn(),
}));

vi.mock('../../../../src/services/report.service', () => ({
  deleteReportService: vi.fn(),
  getReportByIdService: vi.fn(),
  updateReportService: vi.fn(),
}));

describe('deleteDependencies.service', () => {
  let mockTransaction: Transaction;
  const mockUserId = 'user-123';

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    } as unknown as Transaction;

    vi.clearAllMocks();
  });

  describe('processDeleteDataSourceDependencies', () => {
    it('should process data layer dependencies successfully', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      (deleteDataLayerService as any).mockResolvedValue(undefined);

      await processDeleteDataSourceDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      expect(deleteDataLayerService).toHaveBeenCalledWith(
        'layer-123',
        mockUserId,
        mockTransaction
      );
    });

    it('should handle data layer with maps and plots', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [],
            Plots: [],
            Reports: [],
          } as MapWithActions,
        ],
        Plots: [
          {
            id: 'plot-123',
            name: 'Test Plot',
            plot_type: 'LINE',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      };

      (deletePlotService as any).mockResolvedValue(undefined);
      (deleteDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);

      await processDeleteDataSourceDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      expect(deletePlotService).toHaveBeenCalledWith(
        'layer-123',
        'plot-123',
        mockUserId,
        mockTransaction
      );
      expect(deleteDataLayerService).toHaveBeenCalledWith(
        'layer-123',
        mockUserId,
        mockTransaction
      );
    });

    it('should throw error if deletion fails', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      const error = new Error('Deletion failed');
      (deleteDataLayerService as any).mockRejectedValue(error);

      await expect(
        processDeleteDataSourceDependencies(
          mockDataLayer,
          mockUserId,
          mockTransaction
        )
      ).rejects.toThrow('Deletion failed');
    });
  });

  describe('processDataLayerMaps', () => {
    it('should handle DISASSOCIATE action and update reports after disassociation', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [
              {
                id: 'layer-key-to-remove',
                datalayer_id: 'layer-456',
                key: 'layer-key-to-remove',
                configuration: {},
                actions: DeleteActions.DISASSOCIATE,
              },
            ],
            Plots: [
              {
                id: 'plot-456',
                name: 'Test Plot to Remove',
                plot_type: 'LINE',
                created_at: new Date(),
                updated_at: new Date(),
                actions: DeleteActions.DISASSOCIATE,
              },
            ],
            Reports: [
              {
                id: 'report-123',
                name: 'Test Report',
                layers: ['layer-key-to-remove', 'layer-keep'],
                plots: ['plot-456', 'plot-keep'],
                created_at: new Date(),
                updated_at: new Date(),
                actions: DeleteActions.REMOVE,
              },
            ],
          } as MapWithActions,
        ],
        Plots: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);

      const mockActualReport = {
        id: 'report-123',
        name: 'Test Report',
        layers: ['layer-key-to-remove', 'layer-keep'],
        plots: ['plot-456', 'plot-keep'],
      };
      (getReportByIdService as any).mockResolvedValue(mockActualReport);
      (updateReportService as any).mockResolvedValue(undefined);

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      expect(dissasociateMapDataLayerService).toHaveBeenCalledWith(
        'map-123',
        mockTransaction,
        'layer-456'
      );
      expect(dissasociateMapPlotService).toHaveBeenCalledWith(
        'map-123',
        mockTransaction,
        'plot-456'
      );
      expect(getReportByIdService).toHaveBeenCalledWith(
        'map-123',
        'report-123',
        mockUserId
      );
      expect(updateReportService).toHaveBeenCalledWith(
        'map-123',
        'report-123',
        {
          ...mockActualReport,
          layers: ['layer-keep'],
          plots: ['plot-keep'],
        },
        mockUserId,
        mockTransaction,
        false
      );
    });

    it('should handle REMOVE action on maps', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.REMOVE,
            MapDatalayers: [],
            Plots: [],
            Reports: [
              {
                id: 'report-123',
                name: 'Test Report',
                layers: ['layer-123'],
                plots: ['plot-123'],
                created_at: new Date(),
                updated_at: new Date(),
                actions: DeleteActions.REMOVE,
              },
            ],
          } as MapWithActions,
        ],
        Plots: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (deleteReportService as any).mockResolvedValue(undefined);
      (deleteMapService as any).mockResolvedValue(undefined);

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      expect(deleteReportService).toHaveBeenCalledWith(
        'map-123',
        'report-123',
        mockUserId,
        mockTransaction
      );
      expect(deleteMapService).toHaveBeenCalledWith(
        'map-123',
        mockUserId,
        mockTransaction
      );
    });

    it('should update report when all layers are disassociated', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [
              {
                id: 'only-layer-key',
                datalayer_id: 'layer-456',
                key: 'only-layer-key',
                configuration: {},
                actions: DeleteActions.DISASSOCIATE,
              },
            ],
            Plots: [],
            Reports: [
              {
                id: 'report-123',
                name: 'Test Report',
                layers: ['only-layer-key'],
                plots: [],
                created_at: new Date(),
                updated_at: new Date(),
                actions: DeleteActions.REMOVE,
              },
            ],
          } as MapWithActions,
        ],
        Plots: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);

      const mockActualReport = {
        id: 'report-123',
        name: 'Test Report',
        layers: ['only-layer-key'],
        plots: [],
      };
      (getReportByIdService as any).mockResolvedValue(mockActualReport);
      (updateReportService as any).mockResolvedValue(undefined);

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      expect(updateReportService).toHaveBeenCalledWith(
        'map-123',
        'report-123',
        {
          ...mockActualReport,
          layers: [],
          plots: [],
        },
        mockUserId,
        mockTransaction,
        true
      );
    });

    it('should not update report when no changes detected', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [
              {
                datalayer_id: 'layer-456',
                key: 'layer-key-not-in-report',
                configuration: {},
                actions: DeleteActions.DISASSOCIATE,
              },
            ],
            Plots: [],
            Reports: [
              {
                id: 'report-123',
                name: 'Test Report',
                layers: ['other-layer'],
                plots: [],
                created_at: new Date(),
                updated_at: new Date(),
                actions: DeleteActions.REMOVE,
              },
            ],
          } as MapWithActions,
        ],
        Plots: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (getReportByIdService as any).mockResolvedValue(undefined);
      (updateReportService as any).mockResolvedValue(undefined);

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      expect(getReportByIdService).not.toHaveBeenCalled();
      expect(updateReportService).not.toHaveBeenCalled();
    });

    it('should handle multiple maps with different actions', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map 1',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [],
            Plots: [],
            Reports: [],
          } as MapWithActions,
          {
            id: 'map-456',
            name: 'Test Map 2',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.REMOVE,
            MapDatalayers: [],
            Plots: [],
            Reports: [],
          } as MapWithActions,
        ],
        Plots: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (deleteReportService as any).mockResolvedValue(undefined);
      (deleteMapService as any).mockResolvedValue(undefined);

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      expect(deleteMapService).toHaveBeenCalledWith(
        'map-456',
        mockUserId,
        mockTransaction
      );
    });

    it('should handle empty maps list', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      expect(dissasociateMapDataLayerService).not.toHaveBeenCalled();
      expect(deleteMapService).not.toHaveBeenCalled();
    });

    it('should skip MapDatalayers and Plots with non-DISASSOCIATE actions', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [
              {
                datalayer_id: 'layer-456',
                key: 'layer-key',
                configuration: {},
                actions: DeleteActions.REMOVE, // Not DISASSOCIATE
              },
            ],
            Plots: [
              {
                id: 'plot-123',
                name: 'Test Plot',
                plot_type: 'LINE',
                created_at: new Date(),
                updated_at: new Date(),
                actions: DeleteActions.REMOVE, // Not DISASSOCIATE
              },
            ],
            Reports: [],
          } as MapWithActions,
        ],
        Plots: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      // Should not call disassociate for items with non-DISASSOCIATE actions
      expect(dissasociateMapDataLayerService).not.toHaveBeenCalled();
      expect(dissasociateMapPlotService).not.toHaveBeenCalled();
    });

    it('should handle maps with both empty and non-empty MapDatalayers and Plots', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: undefined as any, // Null/undefined
            Plots: undefined as any, // Null/undefined
            Reports: [],
          } as MapWithActions,
        ],
        Plots: [],
      };

      await processDataLayerMaps(mockDataLayer, mockUserId, mockTransaction);

      expect(dissasociateMapDataLayerService).not.toHaveBeenCalled();
      expect(dissasociateMapPlotService).not.toHaveBeenCalled();
    });
  });

  describe('deleteDataLayerPlots', () => {
    it('should delete all plots from data layer', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [
          {
            id: 'plot-123',
            name: 'Test Plot 1',
            plot_type: 'LINE',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            id: 'plot-456',
            name: 'Test Plot 2',
            plot_type: 'BAR',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      };

      (deletePlotService as any).mockResolvedValue(undefined);
      (deleteDataLayerService as any).mockResolvedValue(undefined);

      await processDeleteDataSourceDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      expect(deletePlotService).toHaveBeenCalledWith(
        'layer-123',
        'plot-123',
        mockUserId,
        mockTransaction
      );
      expect(deletePlotService).toHaveBeenCalledWith(
        'layer-123',
        'plot-456',
        mockUserId,
        mockTransaction
      );
      expect(deleteDataLayerService).toHaveBeenCalledWith(
        'layer-123',
        mockUserId,
        mockTransaction
      );
    });

    it('should handle empty plots list', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      (deleteDataLayerService as any).mockResolvedValue(undefined);

      await processDeleteDataSourceDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      expect(deletePlotService).not.toHaveBeenCalled();
      expect(deleteDataLayerService).toHaveBeenCalledWith(
        'layer-123',
        mockUserId,
        mockTransaction
      );
    });

    it('should handle null plots gracefully', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: undefined as any,
      };

      (deleteDataLayerService as any).mockResolvedValue(undefined);

      await processDeleteDataSourceDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      expect(deletePlotService).not.toHaveBeenCalled();
      expect(deleteDataLayerService).toHaveBeenCalledWith(
        'layer-123',
        mockUserId,
        mockTransaction
      );
    });
  });

  describe('processDeleteMapDependencies', () => {
    it('should disassociate all map dependencies successfully', async () => {
      const mockMap: MapWithActions = {
        id: 'map-123',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
        MapDatalayers: [],
        Plots: [],
        Reports: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);

      await processDeleteMapDependencies(mockMap, mockUserId, mockTransaction);

      expect(dissasociateMapDataLayerService).toHaveBeenCalledWith(
        'map-123',
        mockTransaction
      );
      expect(dissasociateMapPlotService).toHaveBeenCalledWith(
        'map-123',
        mockTransaction
      );
      expect(dissasociateMapMunicipalityService).toHaveBeenCalledWith(
        'map-123',
        mockTransaction
      );
    });

    it('should delete all reports before disassociation', async () => {
      const mockMap: MapWithActions = {
        id: 'map-123',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
        MapDatalayers: [],
        Plots: [],
        Reports: [
          {
            id: 'report-123',
            name: 'Test Report 1',
            layers: [],
            plots: [],
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.REMOVE,
          },
          {
            id: 'report-456',
            name: 'Test Report 2',
            layers: [],
            plots: [],
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.REMOVE,
          },
        ],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);
      (deleteReportService as any).mockResolvedValue(undefined);

      await processDeleteMapDependencies(mockMap, mockUserId, mockTransaction);

      expect(deleteReportService).toHaveBeenCalledTimes(2);
      expect(deleteReportService).toHaveBeenCalledWith(
        'map-123',
        'report-123',
        mockUserId,
        mockTransaction
      );
      expect(deleteReportService).toHaveBeenCalledWith(
        'map-123',
        'report-456',
        mockUserId,
        mockTransaction
      );
    });

    it('should handle map with no reports gracefully', async () => {
      const mockMap: MapWithActions = {
        id: 'map-123',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
        MapDatalayers: [],
        Plots: [],
        Reports: undefined as any,
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);

      await processDeleteMapDependencies(mockMap, mockUserId, mockTransaction);

      expect(deleteReportService).not.toHaveBeenCalled();
      expect(dissasociateMapDataLayerService).toHaveBeenCalledWith(
        'map-123',
        mockTransaction
      );
    });

    it('should throw error if disassociation fails', async () => {
      const mockMap: MapWithActions = {
        id: 'map-123',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
        MapDatalayers: [],
        Plots: [],
        Reports: [],
      };

      const error = new Error('Disassociation failed');
      (dissasociateMapDataLayerService as any).mockRejectedValue(error);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);

      await expect(
        processDeleteMapDependencies(mockMap, mockUserId, mockTransaction)
      ).rejects.toThrow('Disassociation failed');
    });

    it('should call disassociate municipality service', async () => {
      const mockMap: MapWithActions = {
        id: 'map-456',
        name: 'Map with Municipality',
        style_url: 'http://example.com/style.json',
        created_at: new Date(),
        updated_at: new Date(),
        actions: DeleteActions.REMOVE,
        MapDatalayers: [],
        Plots: [],
        Reports: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);

      await processDeleteMapDependencies(mockMap, mockUserId, mockTransaction);

      expect(dissasociateMapMunicipalityService).toHaveBeenCalledWith(
        'map-456',
        mockTransaction
      );
      expect(dissasociateMapMunicipalityService).toHaveBeenCalledTimes(1);
    });
  });

  describe('processDeleteDataLayerDependencies', () => {
    it('should process data layer maps and plots without deletion', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [],
            Plots: [],
            Reports: [],
          } as MapWithActions,
        ],
        Plots: [
          {
            id: 'plot-123',
            name: 'Test Plot',
            plot_type: 'LINE',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (deletePlotService as any).mockResolvedValue(undefined);

      await processDeleteDataLayerDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      // Since there are no MapDatalayers with DISASSOCIATE action, dissasociateMapDataLayerService won't be called
      expect(dissasociateMapDataLayerService).not.toHaveBeenCalled();
      expect(deletePlotService).toHaveBeenCalledWith(
        'layer-123',
        'plot-123',
        mockUserId,
        mockTransaction
      );
      // DataLayer itself should NOT be deleted
      expect(deleteDataLayerService).not.toHaveBeenCalled();
    });

    it('should handle multiple maps with different actions', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map 1',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.DISASSOCIATE,
            MapDatalayers: [],
            Plots: [],
            Reports: [],
          } as MapWithActions,
          {
            id: 'map-456',
            name: 'Test Map 2',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.REMOVE,
            MapDatalayers: [],
            Plots: [],
            Reports: [],
          } as MapWithActions,
        ],
        Plots: [],
      };

      (dissasociateMapDataLayerService as any).mockResolvedValue(undefined);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (deleteReportService as any).mockResolvedValue(undefined);
      (deleteMapService as any).mockResolvedValue(undefined);

      await processDeleteDataLayerDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      // For DISASSOCIATE map - since there are no MapDatalayers, dissasociateMapDataLayerService with specific id won't be called
      // But for REMOVE map, dissasociateMapDataLayerService is called without datalayer_id
      expect(dissasociateMapDataLayerService).toHaveBeenCalledWith(
        'map-456',
        mockTransaction
      );
      // For REMOVE map - should delete reports and map
      expect(deleteReportService).not.toHaveBeenCalled(); // No reports in this test
      expect(deleteMapService).toHaveBeenCalledWith(
        'map-456',
        mockUserId,
        mockTransaction
      );
    });

    it('should handle empty maps and plots', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [],
      };

      await processDeleteDataLayerDependencies(
        mockDataLayer,
        mockUserId,
        mockTransaction
      );

      expect(dissasociateMapDataLayerService).not.toHaveBeenCalled();
      expect(deletePlotService).not.toHaveBeenCalled();
      expect(deleteDataLayerService).not.toHaveBeenCalled();
    });

    it('should throw error if map processing fails', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [
          {
            id: 'map-123',
            name: 'Test Map',
            style_url: 'http://example.com/style.json',
            created_at: new Date(),
            updated_at: new Date(),
            actions: DeleteActions.REMOVE,
            MapDatalayers: [],
            Plots: [],
            Reports: [],
          } as MapWithActions,
        ],
        Plots: [],
      };

      const error = new Error('Map processing failed');
      (dissasociateMapDataLayerService as any).mockRejectedValue(error);
      (dissasociateMapPlotService as any).mockResolvedValue(undefined);
      (deleteReportService as any).mockResolvedValue(undefined);
      (deleteMapService as any).mockResolvedValue(undefined);

      await expect(
        processDeleteDataLayerDependencies(
          mockDataLayer,
          mockUserId,
          mockTransaction
        )
      ).rejects.toThrow('Map processing failed');
    });

    it('should throw error if plot deletion fails', async () => {
      const mockDataLayer: IDataLayer = {
        id: 'layer-123',
        name: 'Test Layer',
        datasource_id: 'datasource-123',
        type: 'BASE',
        created_at: new Date(),
        updated_at: new Date(),
        Maps: [],
        Plots: [
          {
            id: 'plot-123',
            name: 'Test Plot',
            plot_type: 'LINE',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      };

      const error = new Error('Plot deletion failed');
      (deletePlotService as any).mockRejectedValue(error);

      await expect(
        processDeleteDataLayerDependencies(
          mockDataLayer,
          mockUserId,
          mockTransaction
        )
      ).rejects.toThrow('Plot deletion failed');
    });
  });

  describe('processDeleteMunicipalityDependencies', () => {
    it('should disassociate municipality from map', async () => {
      const mockMap: IMap = {
        id: 'map-123',
        name: 'Test Map',
        style_url: 'http://example.com/style.json',
        created_at: new Date(),
        updated_at: new Date(),
      };

      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);

      await processDeleteMunicipalityDependencies(mockMap, mockTransaction);

      expect(dissasociateMapMunicipalityService).toHaveBeenCalledWith(
        'map-123',
        mockTransaction
      );
    });

    it('should handle disassociation successfully', async () => {
      const mockMap: IMap = {
        id: 'map-456',
        name: 'Municipality Map',
        style_url: 'http://example.com/municipality-style.json',
        created_at: new Date(),
        updated_at: new Date(),
      };

      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);

      await expect(
        processDeleteMunicipalityDependencies(mockMap, mockTransaction)
      ).resolves.not.toThrow();

      expect(dissasociateMapMunicipalityService).toHaveBeenCalledTimes(1);
    });

    it('should throw error if disassociation fails', async () => {
      const mockMap: IMap = {
        id: 'map-789',
        name: 'Failing Map',
        style_url: 'http://example.com/failing-style.json',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const error = new Error('Municipality disassociation failed');
      (dissasociateMapMunicipalityService as any).mockRejectedValue(error);

      await expect(
        processDeleteMunicipalityDependencies(mockMap, mockTransaction)
      ).rejects.toThrow('Municipality disassociation failed');
    });

    it('should work with multiple different maps', async () => {
      const mockMaps: IMap[] = [
        {
          id: 'map-1',
          name: 'Map 1',
          style_url: 'http://example.com/style1.json',
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          id: 'map-2',
          name: 'Map 2',
          style_url: 'http://example.com/style2.json',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      (dissasociateMapMunicipalityService as any).mockResolvedValue(undefined);

      for (const map of mockMaps) {
        await processDeleteMunicipalityDependencies(map, mockTransaction);
      }

      expect(dissasociateMapMunicipalityService).toHaveBeenCalledTimes(2);
      expect(dissasociateMapMunicipalityService).toHaveBeenNthCalledWith(
        1,
        'map-1',
        mockTransaction
      );
      expect(dissasociateMapMunicipalityService).toHaveBeenNthCalledWith(
        2,
        'map-2',
        mockTransaction
      );
    });
  });
});

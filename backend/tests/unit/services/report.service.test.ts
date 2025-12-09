// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { Op } from 'sequelize';
import { Report } from '../../../src/models/report.model.js';
import { Map } from '../../../src/models/map.model.js';
import { MapDatalayer } from '../../../src/models/mapDatalayer.model.js';
import { MapPlot } from '../../../src/models/mapPlot.model.js';
import { Plot } from '../../../src/models/plot.model.js';
import {
  createReportService,
  getReportsService,
  getReportByIdService,
  getReportByNameService,
  listReportsService,
  updateReportService,
  deleteReportService,
  getReportWithMapAndPlotsByIdService,
  validateReportAccess,
  validateMapAccess,
  getAllReportsData,
  getAllReportsDataWithFilter,
  generateReportWithInstanceService,
} from '../../../src/services/report.service.js';
import {
  createAssetHandler,
  updateAssetHandler,
  deleteAssetHandler,
} from '../../../src/utils/assetHelper.js';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service.js';
import { AssetsType, RelationType } from '../../../src/types/asset.type.js';
import { FilterParams } from '../../../src/types/filter.type.js';
import { MapScope } from '../../../src/types/map.types.js';
import { Roles } from '../../../src/types/roles.enum.js';
import { getMapByIdService } from '../../../src/services/map.service.js';
import { generateReportFileService } from '../../../src/services/report-file.service.js';
import { createInstanceWithDocumentService } from '../../../src/services/instance.service.js';

vi.mock('../../../src/models/report.model.js');
vi.mock('../../../src/models/map.model.js');
vi.mock('../../../src/models/mapDatalayer.model.js');
vi.mock('../../../src/models/mapPlot.model.js');
vi.mock('../../../src/models/plot.model.js');
vi.mock('../../../src/utils/assetHelper.js');
vi.mock('../../../src/services/asset.service.js');
vi.mock('../../../src/services/report-file.service.js');
vi.mock('../../../src/services/instance.service.js');
vi.mock('../../../src/services/map.service.js');

const TEST_REPORT_FREQUENCY =
  'DTSTART:20251210T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20360210T225959Z';

describe('Report Service', () => {
  let mockTransaction: any;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    const mockSequelize = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
    };

    // @ts-ignore
    Report.sequelize = mockSequelize;

    // Mock getAttributes for buildQuery to work with the pure function
    // @ts-ignore
    Report.getAttributes = vi.fn().mockReturnValue({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      description: { type: { constructor: { name: 'STRING' } } },
      map_id: { type: { constructor: { name: 'UUID' } } },
      owner_id: { type: { constructor: { name: 'UUID' } } },
      scope: { type: { constructor: { name: 'ENUM' } } },
      layers: { type: { constructor: { name: 'JSONB' } } },
      plots: { type: { constructor: { name: 'JSONB' } } },
      frecuency: { type: { constructor: { name: 'STRING' } } },
      next_run: { type: { constructor: { name: 'DATE' } } },
      createdAt: { type: { constructor: { name: 'DATE' } } },
      updatedAt: { type: { constructor: { name: 'DATE' } } },
    });

    vi.clearAllMocks();
  });

  describe('getReportByNameService', () => {
    it('should get report by name successfully', async () => {
      const name = 'Test Report';
      const mapId = 'map-123';
      const mockReport = {
        id: 'report-123',
        name,
        map_id: mapId,
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByNameService(name, mapId);

      expect(Report.findOne).toHaveBeenCalledOnce();
      const callArgs = vi.mocked(Report.findOne).mock.calls[0][0];

      expect(callArgs).toBeDefined();
      if (callArgs && 'where' in callArgs) {
        const whereClause = callArgs.where as any;
        expect(whereClause[Op.and]).toBeDefined();
        expect(Array.isArray(whereClause[Op.and])).toBe(true);
        expect(whereClause[Op.and]).toHaveLength(2);
      } else {
        throw new Error('callArgs.where is undefined');
      }

      expect(result).toEqual(mockReport);
    });

    it('should return null when report is not found', async () => {
      const name = 'Non-existent Report';
      const mapId = 'map-123';

      vi.mocked(Report.findOne).mockResolvedValue(null);

      const result = await getReportByNameService(name, mapId);

      expect(result).toBeNull();
    });

    it('should throw error when name or mapId are missing', async () => {
      await expect(getReportByNameService('', 'map-123')).rejects.toThrow(
        'Name and Map ID are required'
      );
      await expect(getReportByNameService('Report Name', '')).rejects.toThrow(
        'Name and Map ID are required'
      );
    });
  });

  describe('createReportService', () => {
    it('should create a report successfully', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: userId,
        dataValues: {
          id: 'report-123',
          ...reportData,
          map_id: mapId,
          owner_id: userId,
          scope: reportData.scope,
          layers: reportData.layers,
          plots: reportData.plots,
          frecuency: reportData.frecuency,
        },
      };

      const mockAssetBody = {
        name: 'Test Asset',
        type: 'REPORT',
      };

      const mockMapDataLayers = [{ key: 'layer-1' }];

      const mockMapPlots = [
        { dataValues: { id: 'plot-1' } },
        { dataValues: { id: 'plot-2' } },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );
      vi.mocked(Plot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createReportService(mapId, reportData, userId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);

      expect(Report.findOne).toHaveBeenCalledOnce();
      const findOneCallArgs = vi.mocked(Report.findOne).mock.calls[0][0];

      expect(findOneCallArgs).toBeDefined();
      if (findOneCallArgs && 'where' in findOneCallArgs) {
        const whereClause = findOneCallArgs.where as any;
        expect(whereClause[Op.and]).toBeDefined();
        expect(Array.isArray(whereClause[Op.and])).toBe(true);
      } else {
        throw new Error('findOneCallArgs.where is undefined');
      }

      expect(MapDatalayer.findAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          key: { [Op.in]: reportData.layers },
        },
      });

      expect(Plot.findAll).toHaveBeenCalledWith({
        include: [
          {
            model: Map,
            where: { id: mapId },
            through: { attributes: [] },
          },
        ],
      });

      expect(Report.create).toHaveBeenCalledWith(
        {
          name: reportData.name,
          description: reportData.description,
          map_id: mapId,
          owner_id: userId,
          scope: reportData.scope,
          layers: reportData.layers,
          plots: reportData.plots,
          frecuency: reportData.frecuency,
          next_run: expect.any(Date),
        },
        { transaction: mockTransaction }
      );

      expect(createAssetHandler).toHaveBeenCalledWith(
        reportData,
        [
          {
            relationName: 'Map',
            relationType: RelationType.PARENT,
          },
        ],
        userId,
        mockReport.dataValues,
        mockReport.dataValues.id,
        AssetsType.REPORT
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockReport);
    });

    it('should handle plots without dataValues by using getDataValue', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: ['plot-1', 'plot-2'],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: userId,
        dataValues: {
          id: 'report-123',
          ...reportData,
          map_id: mapId,
          owner_id: userId,
          scope: reportData.scope,
          layers: reportData.layers,
          plots: reportData.plots,
          frecuency: reportData.frecuency,
        },
      };

      const mockAssetBody = {
        name: 'Test Asset',
        type: 'REPORT',
      };

      const mockMapPlots = [
        { dataValues: { id: 'plot-1' } },
        { getDataValue: vi.fn().mockReturnValue('plot-2') },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
      vi.mocked(Plot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createReportService(mapId, reportData, userId);

      expect(Plot.findAll).toHaveBeenCalledWith({
        include: [
          {
            model: Map,
            where: { id: mapId },
            through: { attributes: [] },
          },
        ],
      });

      expect(mockMapPlots[1].getDataValue).toHaveBeenCalledWith('id');

      expect(Report.create).toHaveBeenCalledWith(
        {
          name: reportData.name,
          description: reportData.description,
          map_id: mapId,
          owner_id: userId,
          scope: reportData.scope,
          layers: reportData.layers,
          plots: reportData.plots,
          frecuency: reportData.frecuency,
          next_run: expect.any(Date),
        },
        { transaction: mockTransaction }
      );

      expect(result).toEqual(mockReport);
    });

    it('should create report with empty layers and plots successfully', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: userId,
        dataValues: {
          id: 'report-123',
          ...reportData,
          map_id: mapId,
          owner_id: userId,
          scope: reportData.scope,
          layers: reportData.layers,
          plots: reportData.plots,
          frecuency: reportData.frecuency,
        },
      };

      const mockAssetBody = {
        name: 'Test Asset',
        type: 'REPORT',
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createReportService(mapId, reportData, userId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledOnce();
      expect(Report.create).toHaveBeenCalledWith(
        {
          name: reportData.name,
          description: reportData.description,
          map_id: mapId,
          owner_id: userId,
          scope: reportData.scope,
          layers: reportData.layers,
          plots: reportData.plots,
          frecuency: reportData.frecuency,
          next_run: expect.any(Date),
        },
        { transaction: mockTransaction }
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockReport);
    });

    it('should throw error when map is not found', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        createReportService('map-123', reportData, 'user-123')
      ).rejects.toThrow('Map not found');
    });

    it('should throw error when report name already exists in map', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      const mockMap = { id: mapId };
      const existingReport = { id: 'existing-report' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(existingReport as any);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Report name already exists');
    });

    it('should throw error when layer keys are invalid', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: ['invalid-layer-1', 'invalid-layer-2'],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      const mockMap = { id: mapId };
      const mockMapDataLayers = [
        { key: 'valid-layer-1' },
        { key: 'valid-layer-2' },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow(
        'Invalid layer IDs (not associated with this map): invalid-layer-1, invalid-layer-2'
      );
    });

    it('should throw error when plot IDs are invalid', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: ['invalid-plot-1', 'invalid-plot-2'],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
      };

      const mockMap = { id: mapId };
      const mockMapPlots = [
        { dataValues: { id: 'valid-plot-1' } },
        { dataValues: { id: 'valid-plot-2' } },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
      vi.mocked(Plot.findAll).mockResolvedValue(mockMapPlots as any);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid plot IDs: invalid-plot-1, invalid-plot-2');
    });

    it('should rollback transaction on error', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
      };

      const mockMap = { id: mapId };
      const error = new Error('Database error');

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(error);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Database error');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should default plots to empty array when creating if plots is undefined', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report No Plots',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: userId,
        dataValues: {
          id: 'report-123',
          ...reportData,
          plots: [],
        },
      };

      const mockAssetBody = { name: 'Test Asset', type: 'REPORT' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      // @ts-ignore
      await createReportService(mapId, reportData, userId);

      expect(Report.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: reportData.name,
          plots: [],
        }),
        { transaction: mockTransaction }
      );
    });
  });

  describe('listReportsService', () => {
    it('should list reports with filters successfully for admin', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [
        { field: 'name', op: 'lk', value: 'Test Report' },
      ];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-1',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: TEST_REPORT_FREQUENCY,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'report-2',
          name: 'Test Report',
          description: 'Description 2',
          owner_id: 'user-2',
          map_id: 'map-1',
          scope: 'RESTRICTED' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [
          { name: { [Op.iLike]: '%Test Report%' } },
          expectedPermissionFilter,
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService(filters, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(2);
      expect(result[0].instances).toBe(0);
      expect(result[1].instances).toBe(0);
    });

    it('should list reports with filters successfully for technician', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.TECHNICIAN];
      const filters: FilterParams[] = [
        { field: 'name', op: 'lk', value: 'Test Report' },
      ];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-1',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [
          { name: { [Op.iLike]: '%Test Report%' } },
          expectedPermissionFilter,
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService(filters, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should list reports with filters successfully for user', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.USER];
      const filters: FilterParams[] = [
        { field: 'name', op: 'lk', value: 'Test Report' },
      ];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-1',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [
          { name: { [Op.iLike]: '%Test Report%' } },
          expectedPermissionFilter,
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService(filters, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should list reports without userRoles (default to admin)', async () => {
      const userId = 'user-123';
      const filters: FilterParams[] = [
        { field: 'name', op: 'lk', value: 'Test Report' },
      ];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-1',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [
          { name: { [Op.iLike]: '%Test Report%' } },
          expectedPermissionFilter,
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService(filters, userId);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should return empty array for user without valid roles', async () => {
      const userId = 'user-123';
      const userRoles: string[] = [];
      const filters: FilterParams[] = [
        { field: 'name', op: 'lk', value: 'Test Report' },
      ];

      const expectedPermissionFilter = { id: { [Op.eq]: null } };
      const expectedCombinedFilter = {
        [Op.and]: [
          { name: { [Op.iLike]: '%Test Report%' } },
          expectedPermissionFilter,
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toEqual([]);
    });

    it('should list reports without filters successfully', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-1',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [{}, expectedPermissionFilter],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService([], userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should list reports when filters is null', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-1',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService([], userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{}, expectedPermissionFilter],
        },
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should list reports when filters is undefined', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-1',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService([], userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{}, expectedPermissionFilter],
        },
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should throw error when userId is missing', async () => {
      const filters: FilterParams[] = [
        { field: 'name', op: 'equals', value: 'Test Report' },
      ];

      await expect(listReportsService(filters, '')).rejects.toThrow(
        'UserId is required'
      );
    });

    it('should return empty array when no reports found', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [
        { field: 'name', op: 'equals', value: 'Non-existent' },
      ];

      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters, userId, userRoles);

      expect(result).toEqual([]);
    });
  });

  describe('getReportsService', () => {
    it('should get all reports for a map successfully for admin', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const mockMap = {
        id: mapId,
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };

      const mockReports = [
        {
          id: 'report-1',
          name: 'Report 1',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-123',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'report-2',
          name: 'Report 2',
          description: 'Description 2',
          owner_id: 'user-2',
          map_id: 'map-123',
          scope: 'PRIVATE' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getReportsService(mapId, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{ map_id: mapId }, expectedPermissionFilter],
        },
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(2);
    });

    it('should get all reports for a map successfully for user', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const userRoles = [Roles.USER];
      const mockMap = {
        id: mapId,
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };

      const mockReports = [
        {
          id: 'report-1',
          name: 'Report 1',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-123',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getReportsService(mapId, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{ map_id: mapId }, expectedPermissionFilter],
        },
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should get all reports for a map without userRoles (default to admin)', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const mockMap = {
        id: mapId,
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };

      const mockReports = [
        {
          id: 'report-1',
          name: 'Report 1',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-123',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getReportsService(mapId, userId);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{ map_id: mapId }, expectedPermissionFilter],
        },
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should return empty array for user without valid roles', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const userRoles: string[] = [];
      const mockMap = {
        id: mapId,
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };

      const expectedPermissionFilter = { id: { [Op.eq]: null } };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await getReportsService(mapId, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{ map_id: mapId }, expectedPermissionFilter],
        },
        order: [['createdAt', 'DESC']],
      });

      expect(result).toEqual([]);
    });

    it('should throw error when mapId is missing', async () => {
      await expect(getReportsService('', 'user-123')).rejects.toThrow(
        'MapId is required'
      );
    });

    it('should throw error when userId is missing', async () => {
      await expect(getReportsService('map-123', '')).rejects.toThrow(
        'UserId is required'
      );
    });

    it('should return empty array when no reports found for map', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await getReportsService(mapId, userId, userRoles);

      expect(result).toEqual([]);
    });
  });

  describe('getReportByIdService', () => {
    it('should get report by id successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockMap = {
        id: mapId,
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(mapId, reportId, userId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledWith({
        where: {
          id: reportId,
          map_id: mapId,
        },
      });

      expect(result).toMatchObject({
        id: reportId,
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC',
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
      });
    });

    it('should throw error when mapId is missing', async () => {
      await expect(
        getReportByIdService('', 'report-123', 'user-123')
      ).rejects.toThrow('MapId is required');
    });

    it('should throw error when reportId is missing', async () => {
      await expect(
        getReportByIdService('map-123', '', 'user-123')
      ).rejects.toThrow('ReportId is required');
    });

    it('should throw error when userId is missing', async () => {
      await expect(
        getReportByIdService('map-123', 'report-123', '')
      ).rejects.toThrow('UserId is required');
    });

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        getReportByIdService('map-123', 'report-123', 'user-123')
      ).rejects.toThrow('Map not found');
    });

    it('should throw error when report is not found', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockMap = {
        id: mapId,
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(
        getReportByIdService(mapId, reportId, userId)
      ).rejects.toThrow('Report not found');
    });
  });

  describe('getReportWithMapAndPlotsByIdService', () => {
    it('should get report by id with map data successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const mockMap = { id: mapId, name: 'Test Map' };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
      };
      const mockMapDatalayers = [
        {
          dataValues: {
            id: 'layer-1',
            map_id: mapId,
            key: 'layer-key-1',
          },
        },
      ];
      const mockMapPlots = [
        {
          dataValues: {
            id: 'plot-1',
            map_id: mapId,
            uuid: 'plot-uuid-1',
          },
        },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue({
        dataValues: mockReport,
      } as any);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDatalayers as any
      );
      vi.mocked(MapPlot.findAll).mockResolvedValue(mockMapPlots as any);

      const result = await getReportWithMapAndPlotsByIdService(mapId, reportId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledWith({
        where: {
          id: reportId,
          map_id: mapId,
        },
        include: [
          {
            model: Map,
            as: 'map',
          },
        ],
      });
      expect(MapDatalayer.findAll).toHaveBeenCalledWith({
        where: { map_id: mapId },
      });
      expect(MapPlot.findAll).toHaveBeenCalledWith({
        where: { map_id: mapId },
      });

      expect(result).toMatchObject({
        id: reportId,
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC',
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
      });
    });

    it('should throw error when mapId is missing', async () => {
      await expect(
        getReportWithMapAndPlotsByIdService('', 'report-123')
      ).rejects.toThrow('MapId is required');
    });

    it('should throw error when reportId is missing', async () => {
      await expect(
        getReportWithMapAndPlotsByIdService('map-123', '')
      ).rejects.toThrow('ReportId is required');
    });

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        getReportWithMapAndPlotsByIdService('map-123', 'report-123')
      ).rejects.toThrow('Map not found');
    });

    it('should throw error when report is not found', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const mockMap = { id: mapId };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(
        getReportWithMapAndPlotsByIdService(mapId, reportId)
      ).rejects.toThrow('Report not found');
    });
  });

  describe('updateReportService', () => {
    it('should update a report successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-2'],
        plots: ['plot-2'],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
      };

      const mockMap = { id: mapId };
      const existingReport = {
        id: reportId,
        dataValues: {
          id: reportId,
          name: 'Original Report',
          description: 'Original Description',
          scope: 'PUBLIC',
          layers: ['layer-1'],
          plots: ['plot-1'],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          map_id: mapId,
          owner_id: userId,
        },
        update: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ key: 'layer-2' }];
      const mockMapPlots = [
        { dataValues: { id: 'plot-2' } },
        { dataValues: { id: 'plot-3' } },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne)
        .mockResolvedValueOnce(existingReport as any)
        .mockResolvedValueOnce(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );
      vi.mocked(Plot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(updateAssetHandler).mockResolvedValue({
        assetId: 'asset-123',
        assetChange: {},
        assetLineage: {},
      } as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await updateReportService(
        mapId,
        reportId,
        updateData,
        userId
      );

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledWith({
        where: { id: reportId, map_id: mapId },
      });
      expect(Report.findOne).toHaveBeenCalledWith({
        where: {
          [Op.and]: [expect.any(Object), { map_id: mapId }],
        },
      });
      expect(MapDatalayer.findAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          key: { [Op.in]: updateData.layers },
        },
      });
      expect(Plot.findAll).toHaveBeenCalledWith({
        include: [
          {
            model: Map,
            where: { id: mapId },
            through: { attributes: [] },
          },
        ],
      });
      expect(existingReport.update).toHaveBeenCalledWith(
        {
          name: updateData.name,
          description: updateData.description,
          scope: updateData.scope,
          layers: updateData.layers,
          plots: updateData.plots,
          frecuency: updateData.frecuency,
          next_run: expect.any(Date),
        },
        { transaction: mockTransaction }
      );
      expect(updateAssetHandler).toHaveBeenCalledWith(
        updateData,
        existingReport.dataValues.id,
        userId,
        existingReport.dataValues,
        [{ relationName: 'Map', relationType: RelationType.PARENT }]
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        {},
        {},
        mockTransaction
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(existingReport);
    });

    it('should update report without changing name successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Original Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-2'],
        plots: ['plot-2'],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
      };

      const mockMap = { id: mapId };
      const existingReport = {
        id: reportId,
        dataValues: {
          id: reportId,
          name: 'Original Report',
          description: 'Original Description',
          scope: 'PUBLIC',
          layers: ['layer-1'],
          plots: ['plot-1'],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          map_id: mapId,
          owner_id: userId,
        },
        update: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ key: 'layer-2' }];
      const mockMapPlots = [
        { dataValues: { id: 'plot-2' } },
        { dataValues: { id: 'plot-3' } },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValueOnce(existingReport as any);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );
      vi.mocked(Plot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(updateAssetHandler).mockResolvedValue({
        assetId: 'asset-123',
        assetChange: {},
        assetLineage: {},
      } as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await updateReportService(
        mapId,
        reportId,
        updateData,
        userId
      );

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledOnce();
      expect(MapDatalayer.findAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          key: { [Op.in]: updateData.layers },
        },
      });
      expect(existingReport.update).toHaveBeenCalledWith(
        {
          name: updateData.name,
          description: updateData.description,
          scope: updateData.scope,
          layers: updateData.layers,
          plots: updateData.plots,
          frecuency: updateData.frecuency,
          next_run: expect.any(Date),
        },
        { transaction: mockTransaction }
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(existingReport);
    });

    it('should throw error when map is not found in update', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
      };

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        updateReportService(mapId, reportId, updateData, userId)
      ).rejects.toThrow('Map not found');
    });

    it('should throw error when report is not found', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
      };

      const mockMap = { id: mapId };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(
        updateReportService(mapId, reportId, updateData, userId)
      ).rejects.toThrow('Report not found');
    });

    it('should throw error when report name already exists', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Existing Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
      };

      const mockMap = { id: mapId };
      const existingReport = {
        id: reportId,
        dataValues: {
          id: reportId,
          name: 'Original Report',
          description: 'Original Description',
          scope: 'PUBLIC',
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          map_id: mapId,
          owner_id: userId,
        },
      };
      const duplicateReport = { id: 'other-report' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne)
        .mockResolvedValueOnce(existingReport as any)
        .mockResolvedValueOnce(duplicateReport as any);

      await expect(
        updateReportService(mapId, reportId, updateData, userId)
      ).rejects.toThrow('Report name already exists');
    });

    it('should rollback transaction on error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'DTSTART=20250101T000000Z\nFREQ=MONTHLY',
      };

      const mockMap = { id: mapId };
      const existingReport = {
        id: reportId,
        dataValues: {
          id: reportId,
          name: 'Original Report',
          description: 'Original Description',
          scope: 'PUBLIC',
          layers: [],
          plots: [],
          frecuency: 'DTSTART=20250101T000000Z\nFREQ=WEEKLY',
          map_id: mapId,
          owner_id: userId,
        },
        update: vi.fn().mockRejectedValue(new Error('Database error')),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne)
        .mockResolvedValueOnce(existingReport as any)
        .mockResolvedValueOnce(null);

      await expect(
        updateReportService(mapId, reportId, updateData, userId)
      ).rejects.toThrow('Database error');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should default plots to empty array when updating if plots is undefined', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-2'],
        frecuency: 'monthly',
      };

      const mockMap = { id: mapId };
      const existingReport = {
        id: reportId,
        dataValues: {
          id: reportId,
          name: 'Original Report',
          map_id: mapId,
          owner_id: userId,
        },
        update: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ key: 'layer-2' }];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValueOnce(existingReport as any);
      vi.mocked(Report.findOne).mockResolvedValueOnce(null);

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );

      vi.mocked(updateAssetHandler).mockResolvedValue({
        assetId: 'asset-123',
        assetChange: {},
        assetLineage: {},
      } as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      // @ts-ignore
      await updateReportService(mapId, reportId, updateData, userId);

      expect(existingReport.update).toHaveBeenCalledWith(
        expect.objectContaining({
          name: updateData.name,
          plots: [],
        }),
        { transaction: mockTransaction }
      );
    });
  });

  describe('deleteReportService', () => {
    it('should delete a report successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const mockMap = { id: mapId };
      const mockReport = {
        id: reportId,
        destroy: vi.fn().mockResolvedValue(undefined),
      };

      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: { deleted: true },
        assetLineage: {},
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await deleteReportService(mapId, reportId, userId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledWith({
        where: { id: reportId, map_id: mapId },
      });
      expect(mockReport.destroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(deleteAssetHandler).toHaveBeenCalledWith(reportId, userId);
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        { deleted: true },
        {},
        mockTransaction
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should throw error when mapId is missing', async () => {
      await expect(
        deleteReportService('', 'report-123', 'user-123')
      ).rejects.toThrow('Map ID is required');
    });

    it('should throw error when reportId is missing', async () => {
      await expect(
        deleteReportService('map-123', '', 'user-123')
      ).rejects.toThrow('Report ID is required');
    });

    it('should throw error when userId is missing', async () => {
      await expect(
        deleteReportService('map-123', 'report-123', '')
      ).rejects.toThrow('Owner ID is required');
    });

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        deleteReportService('map-123', 'report-123', 'user-123')
      ).rejects.toThrow('Map not found');
    });

    it('should throw error when report is not found', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockMap = { id: mapId };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(
        deleteReportService(mapId, reportId, userId)
      ).rejects.toThrow('Report not found');
    });

    it('should rollback transaction on error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockMap = { id: mapId };
      const mockReport = {
        id: reportId,
        destroy: vi.fn().mockRejectedValue(new Error('Database error')),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        deleteReportService(mapId, reportId, userId)
      ).rejects.toThrow('Database error');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should handle asset deletion errors', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockMap = { id: mapId };
      const mockReport = {
        id: reportId,
        destroy: vi.fn().mockResolvedValue(undefined),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);
      vi.mocked(deleteAssetHandler).mockRejectedValue(
        new Error('Asset deletion failed')
      );

      await expect(
        deleteReportService(mapId, reportId, userId)
      ).rejects.toThrow('Asset deletion failed');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });
  });

  describe('validateReportAccess', () => {
    it('should allow access to PUBLIC reports for any user with role', () => {
      const report = { scope: 'PUBLIC', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should allow access to PUBLIC reports for admin', () => {
      const report = { scope: 'PUBLIC', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should allow access to RESTRICTED reports for admin', () => {
      const report = { scope: 'RESTRICTED', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should allow access to RESTRICTED reports for technician', () => {
      const report = { scope: 'RESTRICTED', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.TECHNICIAN];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should deny access to RESTRICTED reports for regular user', () => {
      const report = { scope: 'RESTRICTED', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(false);
    });

    it('should allow access to PRIVATE reports for owner', () => {
      const report = { scope: 'PRIVATE', owner_id: 'user-123' };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should deny access to PRIVATE reports for non-owner', () => {
      const report = { scope: 'PRIVATE', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(false);
    });

    it('should handle reports with dataValues structure', () => {
      const report = {
        dataValues: { scope: 'PUBLIC', owner_id: 'owner-123' },
        scope: 'PRIVATE',
        owner_id: 'different-owner',
      };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should deny access for users without any valid roles', () => {
      const report = { scope: 'PUBLIC', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles: string[] = [];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(false);
    });

    it('should return false for unknown scope', () => {
      const report = { scope: 'UNKNOWN', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const result = validateReportAccess(report, userId, userRoles);

      expect(result).toBe(false);
    });
  });

  describe('validateMapAccess', () => {
    it('should allow access to PUBLIC maps for admin', () => {
      const map = { scope_type: 'PUBLIC', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should allow access to PUBLIC maps for technician', () => {
      const map = { scope_type: 'PUBLIC', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.TECHNICIAN];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should deny access to PUBLIC maps for user without admin/technician roles', () => {
      const map = { scope_type: 'PUBLIC', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(false);
    });

    it('should allow access to RESTRICTED maps for admin', () => {
      const map = { scope_type: 'RESTRICTED', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should allow access to RESTRICTED maps for technician', () => {
      const map = { scope_type: 'RESTRICTED', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.TECHNICIAN];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should deny access to RESTRICTED maps for user without admin/technician roles', () => {
      const map = { scope_type: 'RESTRICTED', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(false);
    });

    it('should allow access to PRIVATE maps for owner', () => {
      const map = { scope_type: 'PRIVATE', owner_id: 'user-123' };
      const userId = 'user-123';
      const userRoles = [Roles.USER];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(true);
    });

    it('should deny access to PRIVATE maps for non-owner', () => {
      const map = { scope_type: 'PRIVATE', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(false);
    });

    it('should work with default empty userRoles', () => {
      const map = { scope_type: 'PRIVATE', owner_id: 'user-123' };
      const userId = 'user-123';

      const result = validateMapAccess(map, userId);

      expect(result).toBe(true);
    });

    it('should return false for unknown scope type', () => {
      const map = { scope_type: 'UNKNOWN', owner_id: 'owner-123' };
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const result = validateMapAccess(map, userId, userRoles);

      expect(result).toBe(false);
    });
  });

  describe('getAllReportsData', () => {
    it('should get all reports data for a map successfully', async () => {
      const mapId = 'map-123';
      const mockMap = { id: mapId };
      const mockReports = [
        { id: 'report-1', name: 'Report 1' },
        { id: 'report-2', name: 'Report 2' },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getAllReportsData(mapId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findAll).toHaveBeenCalledWith({
        where: { map_id: mapId },
        order: [['createdAt', 'DESC']],
      });
      expect(result).toEqual({ reports: mockReports, map: mockMap });
    });

    it('should throw error when mapId is missing', async () => {
      await expect(getAllReportsData('')).rejects.toThrow('MapId is required');
    });

    it('should throw error when map is not found', async () => {
      const mapId = 'non-existent-map';

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(getAllReportsData(mapId)).rejects.toThrow('Map not found');
    });
  });

  describe('getAllReportsDataWithFilter', () => {
    it('should get all reports data with filter successfully', async () => {
      const filters: FilterParams[] = [
        { field: 'name', op: 'equals', value: 'Test Report' },
      ];
      const mockReports = [{ id: 'report-1', name: 'Test Report' }];

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getAllReportsDataWithFilter(filters);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {},
        order: [['createdAt', 'DESC']],
      });
      expect(result).toEqual(mockReports);
    });

    it('should handle empty filters', async () => {
      const filters: FilterParams[] = [];
      const mockReports = [
        { id: 'report-1', name: 'Report 1' },
        { id: 'report-2', name: 'Report 2' },
      ];

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getAllReportsDataWithFilter(filters);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {},
        order: [['createdAt', 'DESC']],
      });
      expect(result).toEqual(mockReports);
    });
  });

  describe('sanitizeDatabaseError', () => {
    it('should sanitize database error with "invalid input syntax" message', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error('invalid input syntax for type uuid');

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should sanitize database error with "violates" message', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error('violates foreign key constraint');

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
    });

    it('should sanitize database error with "constraint" message', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error('constraint violation error');

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
    });

    it('should sanitize database error with "duplicate key" message', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error(
        'duplicate key value violates unique constraint'
      );

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
    });

    it('should sanitize SequelizeValidationError', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error('Validation error');
      dbError.name = 'SequelizeValidationError';

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
    });

    it('should sanitize SequelizeDatabaseError', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error('Database error');
      dbError.name = 'SequelizeDatabaseError';

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
    });

    it('should sanitize SequelizeUniqueConstraintError', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error('Unique constraint error');
      dbError.name = 'SequelizeUniqueConstraintError';

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
    });

    it('should sanitize SequelizeForeignKeyConstraintError', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const dbError = new Error('Foreign key constraint error');
      dbError.name = 'SequelizeForeignKeyConstraintError';

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(dbError);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow('Invalid data provided');
    });

    it('should not sanitize non-Error objects', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const nonErrorObject = { message: 'Not an Error instance' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(nonErrorObject);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toEqual(nonErrorObject);
    });
  });

  describe('validateLayersAndPlots', () => {
    it('should validate layers with full key (UUID + suffix)', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const validLayerKey = '550e8400-e29b-41d4-a716-446655440000-fill';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [validLayerKey],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        dataValues: {
          id: 'report-123',
          ...reportData,
        },
      };

      const mockMapDataLayers = [{ key: validLayerKey }];
      const mockAssetBody = { name: 'Test Asset', type: 'REPORT' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createReportService(mapId, reportData, userId);

      expect(MapDatalayer.findAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          key: { [Op.in]: [validLayerKey] },
        },
      });
      expect(result).toBeDefined();
    });

    it('should throw error for invalid layer key', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const invalidKey = '550e8400-e29b-41d4-a716-446655440000-invalid';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [invalidKey],
        plots: [],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const mockMapDataLayers: any[] = [];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(mockMapDataLayers);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow(
        `Invalid layer IDs (not associated with this map): ${invalidKey}`
      );

      expect(MapDatalayer.findAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          key: { [Op.in]: [invalidKey] },
        },
      });
    });

    it('should validate plots with direct ID', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const validPlotId = '717b1f63-a2e6-4e09-ab32-0d9d209ea9ae';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [validPlotId],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        dataValues: {
          id: 'report-123',
          ...reportData,
        },
      };
      const mockMapPlots = [
        {
          dataValues: { id: validPlotId },
          getDataValue: (key: string) => validPlotId,
        },
      ];
      const mockAssetBody = { name: 'Test Asset', type: 'REPORT' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
      vi.mocked(Plot.findAll).mockResolvedValue(mockMapPlots as any);
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createReportService(mapId, reportData, userId);

      expect(Plot.findAll).toHaveBeenCalledWith({
        include: [
          {
            model: Map,
            where: { id: mapId },
            through: { attributes: [] },
          },
        ],
      });
      expect(result).toBeDefined();
    });

    it('should throw error for invalid plot ID', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const invalidPlotId = '00000000-0000-0000-0000-000000000000';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [invalidPlotId],
        frecuency: 'weekly',
      };

      const mockMap = { id: mapId };
      const mockMapPlots: any[] = [];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
      vi.mocked(Plot.findAll).mockResolvedValue(mockMapPlots);

      await expect(
        createReportService(mapId, reportData, userId)
      ).rejects.toThrow(`Invalid plot IDs: ${invalidPlotId}`);

      expect(Plot.findAll).toHaveBeenCalledWith({
        include: [
          {
            model: Map,
            where: { id: mapId },
            through: { attributes: [] },
          },
        ],
      });
    });
  });

  describe('generateReportWithInstanceService', () => {
    it('should generate report file and create instance successfully', async () => {
      const mapId = '123';
      const reportId = '456';
      const userId = 'user-123';
      const mockMap = { id: mapId, owner: userId };
      const mockPdfBuffer = Buffer.from('pdf-content');
      const mockLogger = { error: vi.fn() };

      vi.mocked(getMapByIdService).mockResolvedValue(mockMap as any);
      vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);
      vi.mocked(createInstanceWithDocumentService).mockResolvedValue({} as any);

      const result = await generateReportWithInstanceService(
        mapId,
        reportId,
        userId,
        mockLogger as any
      );

      expect(result).toEqual(mockPdfBuffer);
      expect(getMapByIdService).toHaveBeenCalledWith(mapId);
      expect(generateReportFileService).toHaveBeenCalledWith(
        mockMap,
        reportId,
        expect.any(Date)
      );
      expect(createInstanceWithDocumentService).toHaveBeenCalledWith(
        { report_id: reportId },
        mockPdfBuffer
      );
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('should throw error when map is not found', async () => {
      const mapId = '123';
      const reportId = '456';
      const userId = 'user-123';
      const mockLogger = { error: vi.fn() };

      vi.mocked(getMapByIdService).mockResolvedValue(null);

      await expect(
        generateReportWithInstanceService(
          mapId,
          reportId,
          userId,
          mockLogger as any
        )
      ).rejects.toThrow('Map not found');
    });

    it('should throw error when user is not the map owner', async () => {
      const mapId = '123';
      const reportId = '456';
      const userId = 'user-123';
      const mapOwnerId = 'different-user';
      const mockMap = { id: mapId, owner: mapOwnerId };
      const mockLogger = { error: vi.fn() };

      vi.mocked(getMapByIdService).mockResolvedValue(mockMap as any);

      await expect(
        generateReportWithInstanceService(
          mapId,
          reportId,
          userId,
          mockLogger as any
        )
      ).rejects.toThrow('Forbidden access to private map');
    });

    it('should log error and rethrow when generateReportFileService fails', async () => {
      const mapId = '123';
      const reportId = '456';
      const userId = 'user-123';
      const mockMap = { id: mapId, owner: userId };
      const mockError = new Error('PDF generation failed');
      const mockLogger = { error: vi.fn() };

      vi.mocked(getMapByIdService).mockResolvedValue(mockMap as any);
      vi.mocked(generateReportFileService).mockRejectedValue(mockError);

      await expect(
        generateReportWithInstanceService(
          mapId,
          reportId,
          userId,
          mockLogger as any
        )
      ).rejects.toThrow('PDF generation failed');

      expect(mockLogger.error).toHaveBeenCalledWith(
        'Error generating report file',
        mockError
      );
    });

    it('should log error but not rethrow when createInstanceWithDocumentService fails', async () => {
      const mapId = '123';
      const reportId = '456';
      const userId = 'user-123';
      const mockMap = { id: mapId, owner: userId };
      const mockPdfBuffer = Buffer.from('pdf-content');
      const mockError = new Error('Instance creation failed');
      const mockLogger = { error: vi.fn() };

      vi.mocked(getMapByIdService).mockResolvedValue(mockMap as any);
      vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);
      vi.mocked(createInstanceWithDocumentService).mockRejectedValue(mockError);

      const result = await generateReportWithInstanceService(
        mapId,
        reportId,
        userId,
        mockLogger as any
      );

      expect(result).toEqual(mockPdfBuffer);
      expect(mockLogger.error).toHaveBeenCalledWith(
        'Error creating instance with document',
        mockError
      );
    });
  });
});

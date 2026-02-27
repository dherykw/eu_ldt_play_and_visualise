// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Instance } from '../../../src/models/instance.model.js';
import { Map } from '../../../src/models/map.model.js';
import { MapDatalayer } from '../../../src/models/mapDatalayer.model.js';
import { Plot } from '../../../src/models/plot.model.js';
import { Report } from '../../../src/models/report.model.js';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service.js';
import {
  createReportService,
  deleteReportService,
  generateReportFileService,
  listReportsService,
  updateReportService,
} from '../../../src/services/report.service.js';
import { AssetsType, RelationType } from '../../../src/types/asset.type.js';
import { FilterParams } from '../../../src/types/filter.type.js';
import { MapScope } from '../../../src/types/map.types.js';
import { ReportBody } from '../../../src/types/report.types.js';
import { Roles } from '../../../src/types/roles.enum.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper.js';

vi.mock('../../../src/models/report.model.js');
vi.mock('../../../src/models/map.model.js');
vi.mock('../../../src/models/instance.model.js');
vi.mock('../../../src/models/mapDatalayer.model.js');
vi.mock('../../../src/models/plot.model.js');
vi.mock('../../../src/utils/assetHelper.js');
vi.mock('../../../src/services/asset.service.js');
vi.mock('../../../src/utils/report.utils.js');
vi.mock('../../../src/services/mapExport.service.js');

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
      created_at: { type: { constructor: { name: 'DATE' } } },
      updated_at: { type: { constructor: { name: 'DATE' } } },
    });
    vi.clearAllMocks();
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

      const mockMapDataLayers = [{ id: 'layer-1' }];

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
          id: { [Op.in]: reportData.layers },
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
        { id: 'valid-layer-1' },
        { id: 'valid-layer-2' },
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
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
        },
        {
          dataValues: {
            id: 'report-2',
            name: 'Test Report',
            description: 'Description 2',
            owner_id: 'user-2',
            map_id: 'map-1',
            scope: 'RESTRICTED' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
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
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['updated_at', 'DESC']],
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
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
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
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['updated_at', 'DESC']],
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
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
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
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['updated_at', 'DESC']],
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
        order: [['updated_at', 'DESC']],
      });

      expect(result).toEqual([]);
    });

    it('should list reports without filters successfully', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [
        {
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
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
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService([], userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['updated_at', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should list reports when filters is null', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [
        {
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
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
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService([], userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{}, expectedPermissionFilter],
        },
        order: [['updated_at', 'DESC']],
      });

      expect(result).toHaveLength(1);
    });

    it('should list reports when filters is undefined', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [
        {
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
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
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService([], userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          [Op.and]: [{}, expectedPermissionFilter],
        },
        order: [['updated_at', 'DESC']],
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

    it('should return paginated reports when page and pageSize provided', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [];

      const mockReports = [
        {
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
        },
      ];

      vi.mocked(Report.findAndCountAll).mockResolvedValue({
        rows: mockReports as any,
        count: 15,
      } as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(
        filters,
        userId,
        userRoles,
        1,
        10
      );

      expect(Report.findAndCountAll).toHaveBeenCalledWith({
        where: expect.any(Object),
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 0,
      });
      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result.total).toBe(15);
        expect(result.page).toBe(1);
        expect(result.pageSize).toBe(10);
        expect(result.reports).toHaveLength(1);
      }
    });

    it('should return paginated reports with correct offset for page 2', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [
        {
          dataValues: {
            id: 'report-3',
            name: 'Test Report 3',
            description: 'Description 3',
            owner_id: 'user-1',
            map_id: 'map-1',
            scope: 'PUBLIC' as MapScope,
            layers: [],
            plots: [],
            frecuency: TEST_REPORT_FREQUENCY,
            created_at: new Date(),
            updated_at: new Date(),
          },
        },
      ];

      vi.mocked(Report.findAndCountAll).mockResolvedValue({
        rows: mockReports as any,
        count: 25,
      } as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService([], userId, userRoles, 2, 10);

      expect(Report.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 10, offset: 10 })
      );
      expect(Array.isArray(result)).toBe(false);
      if (!Array.isArray(result)) {
        expect(result.total).toBe(25);
        expect(result.page).toBe(2);
      }
    });

    it('should return simple array when page and pageSize not provided', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      vi.mocked(Report.findAll).mockResolvedValue([]);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService([], userId, userRoles);

      expect(Array.isArray(result)).toBe(true);
      expect(Report.findAll).toHaveBeenCalled();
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
        frecuency: TEST_REPORT_FREQUENCY,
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
          frecuency: TEST_REPORT_FREQUENCY,
          map_id: mapId,
          owner_id: userId,
          next_run: new Date('2025-12-17T10:00:00Z'),
        },
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ id: 'layer-2' }];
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
      vi.mocked(Instance.findOne).mockResolvedValue({
        created_at: new Date('2025-01-01'),
      } as any);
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
        userId,
        mockTransaction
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
          id: { [Op.in]: updateData.layers },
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
      expect(Instance.findOne).toHaveBeenCalledWith({
        where: { report_id: reportId },
        order: [['created_at', 'DESC']],
        attributes: ['created_at'],
        limit: 1,
        transaction: mockTransaction,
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
        frecuency: TEST_REPORT_FREQUENCY,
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
          frecuency: TEST_REPORT_FREQUENCY,
          map_id: mapId,
          owner_id: userId,
          next_run: new Date('2025-12-17T10:00:00Z'),
        },
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ id: 'layer-2' }];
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
      vi.mocked(Instance.findOne).mockResolvedValue({
        created_at: new Date('2025-01-01'),
      } as any);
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
        userId,
        mockTransaction
      );

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledOnce();
      expect(MapDatalayer.findAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
          id: { [Op.in]: updateData.layers },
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
        frecuency: TEST_REPORT_FREQUENCY,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        updateReportService(
          mapId,
          reportId,
          updateData,
          userId,
          mockTransaction
        )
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
        updateReportService(
          mapId,
          reportId,
          updateData,
          userId,
          mockTransaction
        )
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
        frecuency: TEST_REPORT_FREQUENCY,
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
          frecuency: TEST_REPORT_FREQUENCY,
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
        updateReportService(
          mapId,
          reportId,
          updateData,
          userId,
          mockTransaction
        )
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
        frecuency: TEST_REPORT_FREQUENCY,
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
          frecuency: TEST_REPORT_FREQUENCY,
          map_id: mapId,
          owner_id: userId,
          next_run: new Date('2025-12-17T10:00:00Z'),
        },
        update: vi.fn().mockRejectedValue(new Error('Database error')),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne)
        .mockResolvedValueOnce(existingReport as any)
        .mockResolvedValueOnce(null);

      await expect(
        updateReportService(
          mapId,
          reportId,
          updateData,
          userId,
          mockTransaction
        )
      ).rejects.toThrow('Database error');
    });

    it('should default plots to empty array when updating if plots is undefined', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const updateData: ReportBody = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-2'],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      const mockMap = { id: mapId };
      const existingReport = {
        id: reportId,
        dataValues: {
          id: reportId,
          name: 'Original Report',
          map_id: mapId,
          owner_id: userId,
          next_run: new Date('2025-12-17T10:00:00Z'),
        },
        update: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ id: 'layer-2' }];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValueOnce(existingReport as any);
      vi.mocked(Report.findOne).mockResolvedValueOnce(null);

      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );

      vi.mocked(Instance.findOne).mockResolvedValue({
        created_at: new Date('2025-01-01'),
      } as any);

      vi.mocked(updateAssetHandler).mockResolvedValue({
        assetId: 'asset-123',
        assetChange: {},
        assetLineage: {},
      } as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      await updateReportService(
        mapId,
        reportId,
        updateData,
        userId,
        mockTransaction
      );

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

      const result = await deleteReportService(
        mapId,
        reportId,
        userId,
        mockTransaction
      );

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
      expect(result).toBe(true);
    });

    it('should throw error when mapId is missing', async () => {
      await expect(
        deleteReportService('', 'report-123', 'user-123', mockTransaction)
      ).rejects.toThrow('Map ID is required');
    });

    it('should throw error when reportId is missing', async () => {
      await expect(
        deleteReportService('map-123', '', 'user-123', mockTransaction)
      ).rejects.toThrow('Report ID is required');
    });

    it('should throw error when userId is missing', async () => {
      await expect(
        deleteReportService('map-123', 'report-123', '', mockTransaction)
      ).rejects.toThrow('Owner ID is required');
    });

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        deleteReportService(
          'map-123',
          'report-123',
          'user-123',
          mockTransaction
        )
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
        deleteReportService(mapId, reportId, userId, mockTransaction)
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
        deleteReportService(mapId, reportId, userId, mockTransaction)
      ).rejects.toThrow('Database error');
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
        deleteReportService(mapId, reportId, userId, mockTransaction)
      ).rejects.toThrow('Asset deletion failed');
    });
  });

  describe('generateReportFileService', () => {
    it('should throw error when mapData is null', async () => {
      const reportId = 'report-123';
      const reportDate = new Date();

      await expect(
        generateReportFileService(null, reportId, reportDate)
      ).rejects.toThrow('Map not found');
    });
  });
});

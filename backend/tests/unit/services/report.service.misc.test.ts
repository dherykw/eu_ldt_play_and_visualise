// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Map } from '../../../src/models/map.model.js';
import { MapDatalayer } from '../../../src/models/mapDatalayer.model.js';
import { MapPlot } from '../../../src/models/mapPlot.model.js';
import { Plot } from '../../../src/models/plot.model.js';
import { Report } from '../../../src/models/report.model.js';
import { insertAsset } from '../../../src/services/asset.service.js';
import { createInstanceWithDocumentService } from '../../../src/services/instance.service.js';
import { getMapByIdService } from '../../../src/services/map.service.js';
import { exportMapAsImage } from '../../../src/services/mapExport.service.js';
import {
  createReportService,
  generateReportWithInstanceService,
  getAllReportsData,
  getAllReportsDataWithFilter,
  getReportByIdService,
  getReportByNameService,
  getReportsService,
  getReportWithMapAndPlotsByIdService,
  validateMapAccess,
  validateReportAccess,
} from '../../../src/services/report.service.js';
import { FilterParams } from '../../../src/types/filter.type.js';
import { MapScope } from '../../../src/types/map.types.js';
import { Roles } from '../../../src/types/roles.enum.js';
import { createAssetHandler } from '../../../src/utils/assetHelper.js';

vi.mock('../../../src/models/report.model.js');
vi.mock('../../../src/models/map.model.js');
vi.mock('../../../src/models/mapDatalayer.model.js');
vi.mock('../../../src/models/mapPlot.model.js');
vi.mock('../../../src/models/plot.model.js');
vi.mock('../../../src/utils/assetHelper.js');
vi.mock('../../../src/services/asset.service.js');
vi.mock('../../../src/services/instance.service.js');
vi.mock('../../../src/services/map.service.js');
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
        created_at: new Date(),
        updated_at: new Date(),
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
          created_at: new Date(),
          updated_at: new Date(),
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
          created_at: new Date(),
          updated_at: new Date(),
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
        order: [['created_at', 'DESC']],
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
          created_at: new Date(),
          updated_at: new Date(),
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
        order: [['created_at', 'DESC']],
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
          created_at: new Date(),
          updated_at: new Date(),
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
        order: [['created_at', 'DESC']],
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
        order: [['created_at', 'DESC']],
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
        created_at: new Date(),
        updated_at: new Date(),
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
        created_at: new Date(),
        updated_at: new Date(),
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
        order: [['created_at', 'DESC']],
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
        order: [['created_at', 'DESC']],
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
        order: [['created_at', 'DESC']],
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
      const mockLogger = { error: vi.fn() };

      const pngBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      );

      vi.mocked(getMapByIdService).mockResolvedValue(mockMap as any);
      vi.mocked(createInstanceWithDocumentService).mockResolvedValue({} as any);

      vi.mocked(Report.findOne).mockResolvedValue({
        dataValues: {
          id: reportId,
          name: 'Test Report',
          layers: [],
          plots: [],
        },
      } as any);

      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
      vi.mocked(MapPlot.findAll).mockResolvedValue([]);
      vi.mocked(exportMapAsImage).mockResolvedValue(pngBuffer);

      const result = await generateReportWithInstanceService(
        mapId,
        reportId,
        userId,
        mockLogger as any
      );

      expect(result).toBeDefined();
      expect(getMapByIdService).toHaveBeenCalledWith(mapId);
      expect(createInstanceWithDocumentService).toHaveBeenCalled();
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

      vi.mocked(Report.findOne).mockRejectedValue(mockError);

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
      const mockError = new Error('Instance creation failed');
      const mockLogger = { error: vi.fn() };

      const pngBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      );

      vi.mocked(getMapByIdService).mockResolvedValue(mockMap as any);

      vi.mocked(Report.findOne).mockResolvedValue({
        dataValues: {
          id: reportId,
          name: 'Test Report',
          layers: [],
          plots: [],
        },
      } as any);

      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
      vi.mocked(MapPlot.findAll).mockResolvedValue([]);
      vi.mocked(exportMapAsImage).mockResolvedValue(pngBuffer);
      vi.mocked(createInstanceWithDocumentService).mockRejectedValue(mockError);

      const result = await generateReportWithInstanceService(
        mapId,
        reportId,
        userId,
        mockLogger as any
      );

      expect(result).toBeDefined();
      expect(mockLogger.error).toHaveBeenCalledWith(
        'Error creating instance with document',
        mockError
      );
    });
  });
});

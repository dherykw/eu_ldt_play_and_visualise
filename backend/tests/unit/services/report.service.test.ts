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
import { Plot } from '../../../src/models/plot.model.js';
import {
  createReportService,
  getReportsService,
  getReportByIdService,
  getReportByNameService,
  listReportsService,
  updateReportService,
  deleteReportService,
  getReportWithMapByIdService,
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
import { buildQuery } from '../../../src/utils/buildQueryFilter.js';
import { FilterParams } from '../../../src/types/filter.type.js';
import { MapScope } from '../../../src/types/map.types.js';
import { Roles } from '../../../src/types/roles.enum.js';

vi.mock('../../../src/models/report.model.js');
vi.mock('../../../src/models/map.model.js');
vi.mock('../../../src/models/mapDatalayer.model.js');
vi.mock('../../../src/models/plot.model.js');
vi.mock('../../../src/utils/assetHelper.js');
vi.mock('../../../src/services/asset.service.js');
vi.mock('../../../src/utils/buildQueryFilter.js');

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
        frecuency: 'weekly',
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

      const mockMapDataLayers = [{ key: 'layer-1' }, { key: 'layer-2' }];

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
        where: { map_id: mapId },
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
        },
        { transaction: mockTransaction }
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockReport);
    });

    it('should throw error when mapId is missing', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      await expect(
        createReportService('', reportData, 'user-123')
      ).rejects.toThrow('Map ID is required');
    });

    it('should throw error when request body is missing', async () => {
      await expect(
        createReportService('map-123', null as any, 'user-123')
      ).rejects.toThrow('Body is required');
    });

    it('should throw error when userId is missing', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      await expect(
        createReportService('map-123', reportData, '')
      ).rejects.toThrow('Owner ID is required');
    });

    it('should throw error when required fields are missing', async () => {
      const reportData = {
        name: 'Test Report',
      };

      await expect(
        createReportService('map-123', reportData as any, 'user-123')
      ).rejects.toThrow('Missing required fields');
    });

    it('should throw error when frecuency is empty string', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: '',
      };

      const mockMap = { id: 'map-123' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(
        createReportService('map-123', reportData, 'user-123')
      ).rejects.toThrow('Missing required fields');
    });

    it('should throw error when frecuency is not a string', async () => {
      const invalidReportData: any = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC',
        layers: [],
        plots: [],
        frecuency: 123,
      };

      const mockMap = { id: 'map-123' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(
        createReportService('map-123', invalidReportData, 'user-123')
      ).rejects.toThrow('Invalid frecuency: must be a non-empty string');
    });

    it('should throw error when map is not found', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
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
        frecuency: 'weekly',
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
        frecuency: 'weekly',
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
      ).rejects.toThrow('Invalid layer keys: invalid-layer-1, invalid-layer-2');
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
        frecuency: 'weekly',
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
        frecuency: 'weekly',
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
  });

  describe('listReportsService', () => {
    it('should list reports with filters successfully for admin', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [
        { field: 'name', op: 'equals', value: 'Test Report' },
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
          frecuency: 'weekly',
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
          frecuency: 'monthly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockFilterResult = { name: 'Test Report' };
      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [mockFilterResult, expectedPermissionFilter],
      };

      vi.mocked(buildQuery).mockReturnValue(mockFilterResult);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService(filters, userId, userRoles);

      expect(buildQuery).toHaveBeenCalledWith(filters, Report);
      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(2);
    });

    it('should list reports with filters successfully for technician', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.TECHNICIAN];
      const filters: FilterParams[] = [
        { field: 'name', op: 'equals', value: 'Test Report' },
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
          frecuency: 'weekly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockFilterResult = { name: 'Test Report' };
      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [mockFilterResult, expectedPermissionFilter],
      };

      vi.mocked(buildQuery).mockReturnValue(mockFilterResult);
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
        { field: 'name', op: 'equals', value: 'Test Report' },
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
          frecuency: 'weekly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockFilterResult = { name: 'Test Report' };
      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [mockFilterResult, expectedPermissionFilter],
      };

      vi.mocked(buildQuery).mockReturnValue(mockFilterResult);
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
        { field: 'name', op: 'equals', value: 'Test Report' },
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
          frecuency: 'weekly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockFilterResult = { name: 'Test Report' };
      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [mockFilterResult, expectedPermissionFilter],
      };

      vi.mocked(buildQuery).mockReturnValue(mockFilterResult);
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
        { field: 'name', op: 'equals', value: 'Test Report' },
      ];

      const mockFilterResult = { name: 'Test Report' };
      const expectedPermissionFilter = { id: { [Op.eq]: null } };
      const expectedCombinedFilter = {
        [Op.and]: [mockFilterResult, expectedPermissionFilter],
      };

      vi.mocked(buildQuery).mockReturnValue(mockFilterResult);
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
          frecuency: 'weekly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockFilterResult = {};
      const expectedPermissionFilter = {
        [Op.or]: [
          { scope: 'PUBLIC' },
          { scope: 'RESTRICTED' },
          { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
        ],
      };
      const expectedCombinedFilter = {
        [Op.and]: [mockFilterResult, expectedPermissionFilter],
      };

      vi.mocked(buildQuery).mockReturnValue(mockFilterResult);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService([], userId, userRoles);

      expect(buildQuery).toHaveBeenCalledWith([], Report);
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
          frecuency: 'weekly',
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

      const result = await listReportsService(null as any, userId, userRoles);

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedPermissionFilter,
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
          frecuency: 'weekly',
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

      const result = await listReportsService(
        undefined as any,
        userId,
        userRoles
      );

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedPermissionFilter,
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

      vi.mocked(buildQuery).mockReturnValue({ name: 'Non-existent' });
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
          frecuency: 'weekly',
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
          frecuency: 'monthly',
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

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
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
          frecuency: 'weekly',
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
          frecuency: 'weekly',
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

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(getReportsService('map-123', 'user-123')).rejects.toThrow(
        'Map not found'
      );
    });

    it('should throw error when accessing private map reports without ownership', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const mockMap = {
        id: mapId,
        scope_type: 'PRIVATE',
        owner_id: 'different-user',
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);

      await expect(getReportsService(mapId, userId)).rejects.toThrow(
        'Forbidden access to private map reports'
      );
    });

    it('should allow access to private map reports with ownership', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const mockMap = {
        id: mapId,
        scope_type: 'PRIVATE',
        owner_id: userId,
      };

      const mockReports = [
        {
          id: 'report-1',
          name: 'Report 1',
          description: 'Description 1',
          owner_id: userId,
          map_id: 'map-123',
          scope: 'PRIVATE' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'weekly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getReportsService(mapId, userId);

      expect(result).toHaveLength(1);
      expect(result[0].owner).toBe(userId);
    });

    it('should return empty array when no reports found for map', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const mockMap = {
        id: mapId,
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await getReportsService(mapId, userId, userRoles);

      expect(result).toEqual([]);
    });
  });

  describe('getReportByIdService', () => {
    it('should get report by id successfully for admin', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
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
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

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
        frecuency: 'weekly',
      });
    });

    it('should get report by id successfully for technician with restricted scope', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.TECHNICIAN];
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
        owner_id: 'different-user',
        scope: 'RESTRICTED' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should get report by id successfully for user with public scope', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.USER];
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
        owner_id: 'different-user',
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should get report by id successfully for owner with private scope', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.USER];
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
        owner_id: userId,
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should get report by id without userRoles (default to admin)', async () => {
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
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(mapId, reportId, userId);

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should handle report without dataValues in validateReportAccess', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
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
        owner_id: userId,
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should handle report with dataValues but undefined scope and owner_id in validateReportAccess', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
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
        owner_id: userId,
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        dataValues: {
          scope: undefined,
          owner_id: undefined,
          id: reportId,
          name: 'Test Report',
          description: 'Test Description',
          map_id: mapId,
          layers: ['layer-1'],
          plots: ['plot-1'],
          frecuency: 'weekly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should return false for unknown scope in validateReportAccess', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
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
        scope: 'UNKNOWN' as any,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportByIdService(mapId, reportId, userId, userRoles)
      ).rejects.toThrow('Forbidden access to report');
    });

    it('should throw error when user has no access to restricted report', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.USER];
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
        owner_id: 'different-user',
        scope: 'RESTRICTED' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportByIdService(mapId, reportId, userId, userRoles)
      ).rejects.toThrow('Forbidden access to report');
    });

    it('should throw error when user has no access to private report', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.USER];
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
        owner_id: 'different-user',
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportByIdService(mapId, reportId, userId, userRoles)
      ).rejects.toThrow('Forbidden access to report');
    });

    it('should throw error when user has no valid roles', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles: string[] = [];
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
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportByIdService(mapId, reportId, userId, userRoles)
      ).rejects.toThrow('Forbidden access to report');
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

    it('should throw error when accessing private map report without ownership', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockMap = {
        id: mapId,
        scope_type: 'PRIVATE',
        owner_id: 'different-user',
      };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportByIdService(mapId, reportId, userId)
      ).rejects.toThrow('Forbidden access to private map report');
    });

    it('should allow access to private map report with ownership', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockMap = {
        id: mapId,
        scope_type: 'PRIVATE',
        owner_id: userId,
      };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: userId,
        scope: 'PRIVATE' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(mapId, reportId, userId);

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });
  });

  describe('getReportWithMapByIdService', () => {
    it('should get report by id with map data successfully without auth', async () => {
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
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportWithMapByIdService(mapId, reportId);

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

      expect(result).toMatchObject({
        id: reportId,
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC',
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        map: mockMap,
      });
    });

    it('should get report by id with map data successfully with auth', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const mockMap = {
        id: mapId,
        name: 'Test Map',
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
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportWithMapByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should handle report without dataValues in validateReportAccess with auth', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const mockMap = {
        id: mapId,
        name: 'Test Map',
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: userId,
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportWithMapByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should handle report with dataValues but undefined scope and owner_id in validateReportAccess with auth', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const mockMap = {
        id: mapId,
        name: 'Test Map',
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: userId,
        scope: 'PUBLIC' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
        dataValues: {
          scope: undefined,
          owner_id: undefined,
          id: reportId,
          name: 'Test Report',
          description: 'Test Description',
          map_id: mapId,
          layers: ['layer-1'],
          plots: ['plot-1'],
          frecuency: 'weekly',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportWithMapByIdService(
        mapId,
        reportId,
        userId,
        userRoles
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(reportId);
    });

    it('should return false for unknown scope in validateReportAccess with auth', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const mockMap = {
        id: mapId,
        name: 'Test Map',
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: 'user-123',
        scope: 'UNKNOWN' as any,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportWithMapByIdService(mapId, reportId, userId, userRoles)
      ).rejects.toThrow('Forbidden access to report');
    });

    it('should throw error when user has no access with auth', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.USER];
      const mockMap = {
        id: mapId,
        name: 'Test Map',
        scope_type: 'PUBLIC',
        owner_id: 'different-user',
      };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: 'different-user',
        scope: 'RESTRICTED' as MapScope,
        layers: ['layer-1'],
        plots: ['plot-1'],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportWithMapByIdService(mapId, reportId, userId, userRoles)
      ).rejects.toThrow('Forbidden access to report');
    });

    it('should throw error when accessing private map without ownership', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const mockMap = {
        id: mapId,
        name: 'Test Map',
        scope_type: 'PRIVATE',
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
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
        map: mockMap,
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      await expect(
        getReportWithMapByIdService(mapId, reportId, userId, userRoles)
      ).rejects.toThrow('Forbidden access to private map report');
    });

    it('should throw error when mapId is missing', async () => {
      await expect(
        getReportWithMapByIdService('', 'report-123')
      ).rejects.toThrow('MapId is required');
    });

    it('should throw error when reportId is missing', async () => {
      await expect(getReportWithMapByIdService('map-123', '')).rejects.toThrow(
        'ReportId is required'
      );
    });

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        getReportWithMapByIdService('map-123', 'report-123')
      ).rejects.toThrow('Map not found');
    });

    it('should throw error when report is not found', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const mockMap = { id: mapId };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(
        getReportWithMapByIdService(mapId, reportId)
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
        frecuency: 'monthly',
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
          frecuency: 'weekly',
          map_id: mapId,
          owner_id: userId,
        },
        update: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ key: 'layer-2' }, { key: 'layer-3' }];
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
        where: { map_id: mapId },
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

    it('should throw error when reportId is missing in update', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'monthly',
      };

      await expect(
        updateReportService(mapId, '', updateData, userId)
      ).rejects.toThrow('Report ID is required');
    });

    it('should throw error when reportId is undefined in update', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'monthly',
      };

      await expect(
        updateReportService(mapId, null as any, updateData, userId)
      ).rejects.toThrow('Report ID is required');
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
        frecuency: 'monthly',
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
        frecuency: 'monthly',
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
        frecuency: 'monthly',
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
          frecuency: 'weekly',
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
        frecuency: 'monthly',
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
          frecuency: 'weekly',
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
});

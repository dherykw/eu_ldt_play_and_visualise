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
import { MapPlot } from '../../../src/models/mapPlot.model.js';
import { Plot } from '../../../src/models/plot.model.js';
import { Report } from '../../../src/models/report.model.js';
import {
  addLineage,
  getAssetByDataId,
  insertAsset,
  removeParentLineage,
  updateAssetWithLineage,
} from '../../../src/services/asset.service.js';
import { getMapByIdService } from '../../../src/services/map.service.js';
import {
  createReportService,
  deleteReportService,
  generateReportFileService,
  getReportByIdService,
  getReportsService,
  getReportWithMapAndPlotsByIdService,
  listReportsService,
  updateReportService,
} from '../../../src/services/report.service.js';
import { AssetsType, RelationType } from '../../../src/types/asset.type.js';
import { FilterParams } from '../../../src/types/filter.type.js';
import { MapScope } from '../../../src/types/map.types.js';
import { ReportResponseData } from '../../../src/types/report.types.js';
import { Roles } from '../../../src/types/roles.enum.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper.js';
import * as calculateNextRunModule from '../../../src/utils/calculateNextRun.js';

vi.mock('../../../src/models/report.model.js');
vi.mock('../../../src/models/map.model.js');
vi.mock('../../../src/models/instance.model.js');
vi.mock('../../../src/models/mapDatalayer.model.js');
vi.mock('../../../src/models/mapPlot.model.js');
vi.mock('../../../src/models/plot.model.js');
vi.mock('../../../src/utils/assetHelper.js');
vi.mock('../../../src/services/asset.service.js');
vi.mock('../../../src/services/map.service.js');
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

    (Report.sequelize as any) = mockSequelize;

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
        scope: MapScope.PUBLIC,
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

      const mockMapDataLayers = [{ id: 'layer-1', datalayer_id: 'datalayer-1' }];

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

      const mockMapAsset = {
        dataValues: {
          id: 'map-asset-id',
          name: 'Test Map',
          type: 'Map',
        },
      };
      vi.mocked(getAssetByDataId).mockResolvedValue(mockMapAsset as any);
      vi.mocked(addLineage).mockResolvedValue(undefined);

      const result = await createReportService(mapId, reportData, userId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledOnce();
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

      const createCall = vi.mocked(Report.create).mock.calls[0][0];
      expect(createCall).toEqual({
        name: reportData.name,
        description: reportData.description,
        map_id: mapId,
        owner_id: userId,
        scope: reportData.scope,
        layers: reportData.layers,
        plots: reportData.plots,
        frecuency: reportData.frecuency,
        next_run: createCall?.next_run,
      });
      expect(createCall?.next_run).toBeInstanceOf(Date);

      expect(createAssetHandler).toHaveBeenCalledWith(
        reportData,
        [
          { relationName: 'map_id', relationType: RelationType.CHILD, },
          { relationName: 'layers', relationType: RelationType.USES, },
          { relationName: 'plots', relationType: RelationType.USES, },
        ],
        userId,
        {
          ...mockReport.dataValues,
          layers: [{ id: 'datalayer-1' }],
          plots: [{ id: 'plot-1' }],
        },
        mockReport.dataValues.id,
        AssetsType.REPORT
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(getAssetByDataId).toHaveBeenCalledWith(mapId);
      expect(addLineage).toHaveBeenCalledWith(
        'map-asset-id',
        {
          asset_id: 'report-123',
          relation: RelationType.PARENT,
        },
        mockTransaction
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockReport);
    });

    it('should handle plots without dataValues by using getDataValue', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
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

      const createCallPlots = vi.mocked(Report.create).mock.calls[0][0];
      expect(createCallPlots).toEqual({
        name: reportData.name,
        description: reportData.description,
        map_id: mapId,
        owner_id: userId,
        scope: reportData.scope,
        layers: reportData.layers,
        plots: reportData.plots,
        frecuency: reportData.frecuency,
        next_run: createCallPlots?.next_run,
      });
      expect(createCallPlots?.next_run).toBeInstanceOf(Date);
      expect(result).toEqual(mockReport);
    });

    it('should create report with empty layers and plots successfully', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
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

      const createCallEmpty = vi.mocked(Report.create).mock.calls[0][0];
      expect(createCallEmpty).toEqual({
        name: reportData.name,
        description: reportData.description,
        map_id: mapId,
        owner_id: userId,
        scope: reportData.scope,
        layers: reportData.layers,
        plots: reportData.plots,
        frecuency: reportData.frecuency,
        next_run: createCallEmpty?.next_run,
      });
      expect(createCallEmpty?.next_run).toBeInstanceOf(Date);

      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockReport);
    });

    it('should throw error when map is not found', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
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
        scope: MapScope.PUBLIC,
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
        scope: MapScope.PUBLIC,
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
        scope: MapScope.PUBLIC,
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
        scope: MapScope.PUBLIC,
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

    it('should throw error when user does not have access to a private map', async () => {
      const mapId = 'map-123';
      const mapOwnerId = 'user-a';
      const currentUserId = 'user-b';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
        layers: ['layer-1'],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
      };

      const mockPrivateMap = {
        id: mapId,
        scope_type: 'PRIVATE',
        owner_id: mapOwnerId,
      };

      const mockMapDataLayers = [{ id: 'layer-1' }];

      const mockReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: currentUserId,
        dataValues: {
          id: 'report-123',
          ...reportData,
          map_id: mapId,
          owner_id: currentUserId,
        },
      };

      const mockAssetBody = {
        name: 'Test Asset',
        type: 'REPORT',
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockPrivateMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue(
        mockMapDataLayers as any
      );
      vi.mocked(Plot.findAll).mockResolvedValue([]);
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      await expect(
        createReportService(mapId, reportData, currentUserId)
      ).rejects.toThrow('Forbidden access to private map');

      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(Report.create).not.toHaveBeenCalled();
    });
  });

  describe('listReportsService', () => {
    const createMockReport = (
      id: string,
      name: string,
      description: string,
      ownerId: string,
      mapId: string,
      scope: MapScope,
      mapOwnerId?: string
    ) => ({
      dataValues: {
        id,
        name,
        description,
        owner_id: ownerId,
        map_id: mapId,
        scope,
        layers: [],
        plots: [],
        frecuency: TEST_REPORT_FREQUENCY,
        created_at: new Date(),
        updated_at: new Date(),
      },
      map: {
        owner_id: mapOwnerId,
        dataValues: {
          name: 'Test Map',
          scope_type: 'PUBLIC',
          owner_id: mapOwnerId,
        },
      },
    });

    const BASE_MOCK_REPORT_PUBLIC = createMockReport(
      'report-1',
      'Test Report',
      'Description 1',
      'user-1',
      'map-1',
      MapScope.PUBLIC,
      'user-123'
    );

    const BASE_MOCK_REPORT_RESTRICTED = createMockReport(
      'report-2',
      'Test Report',
      'Description 2',
      'user-2',
      'map-1',
      'RESTRICTED' as MapScope,
      'map-owner-2'
    );

    it('should list reports with filters successfully for admin', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [
        { field: 'name', op: 'lk', value: 'Test Report' },
      ];

      const mockReports = [
        BASE_MOCK_REPORT_PUBLIC,
        BASE_MOCK_REPORT_RESTRICTED,
      ];

      const expectedCombinedFilter = {
        [Op.and]: [
          { name: { [Op.iLike]: '%Test Report%' } },
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = (await listReportsService(
        filters,
        userId,
        userRoles,
        []
      )) as ReportResponseData[];

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        attributes: undefined,
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Map,
            as: 'map',
          },
        ],
      });

      expect(result).toHaveLength(2);
      expect(result[0].instances).toBe(0);
      expect(result[1].instances).toBe(0);
      expect(result[0].map?.isOwner).toBe(true);
      expect(result[1].map?.isOwner).toBe(false);
      expect(result[0].actions?.readOnly).toBe(false);
      expect(result[1].actions?.readOnly).toBe(false);
    });

    it('should list reports without filters successfully for admin', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      const mockReports = [BASE_MOCK_REPORT_PUBLIC];

      const expectedCombinedFilter = {
        [Op.or]: [
          { owner_id: userId },
          { scope: MapScope.PUBLIC },
          { scope: MapScope.RESTRICTED },
          { scope: MapScope.PRIVATE },
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = (await listReportsService(
        [],
        userId,
        userRoles,
        []
      )) as ReportResponseData[];

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        attributes: undefined,
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Map,
            as: 'map',
          },
        ],
      });

      expect(result).toHaveLength(1);
      expect(result[0].map?.isOwner).toBe(true);
      expect(result[0].actions?.readOnly).toBe(false);
    });

    it('should return empty array when no reports found', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [
        { field: 'name', op: 'equals', value: 'Non-existent' },
      ];

      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters, userId, userRoles, []);

      expect(result).toEqual([]);
    });

    it('should return only PUBLIC reports when user has no valid roles', async () => {
      const userId = 'user-123';
      const userRoles: string[] = [];
      const filters: FilterParams[] = [];

      const mockReports = [BASE_MOCK_REPORT_PUBLIC];
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters, userId, userRoles, []) as ReportResponseData[];

      expect(Report.findAll).toHaveBeenCalledWith({
        where: { scope: MapScope.PUBLIC },
        attributes: undefined,
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Map,
            as: 'map',
          },
        ],
      });
      expect(result).toHaveLength(1);
      expect(result[0].actions?.readOnly).toBe(true);
    });

    it('should return only id and name when select parameter is true', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [];
      const mockReports = [
        {
          dataValues: {
            id: 'report-id-1',
            name: 'Report One',
          },
        },
        {
          dataValues: {
            id: 'report-id-2',
            name: 'Report Two',
          },
        },
      ];

      const expectedCombinedFilter = {
        [Op.or]: [
          { owner_id: userId },
          { scope: MapScope.PUBLIC },
          { scope: MapScope.RESTRICTED },
          { scope: MapScope.PRIVATE },
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService(
        filters,
        userId,
        userRoles,
        [],
        undefined,
        undefined,
        true
      );

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        attributes: ['id', 'name'],
        include: [],
        order: [['updated_at', 'DESC']],
      });
      expect(Array.isArray(result)).toBe(true);
      if (Array.isArray(result)) {
        expect(result).toEqual([
          { id: 'report-id-1', name: 'Report One' },
          { id: 'report-id-2', name: 'Report Two' },
        ]);
      }
      expect(Instance.findAll).not.toHaveBeenCalled();
    });

    it('should return paginated select response when select=true with pagination', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [];
      const mockReports = [
        {
          dataValues: {
            id: 'report-id-1',
            name: 'Report One',
          },
        },
        {
          dataValues: {
            id: 'report-id-2',
            name: 'Report Two',
          },
        },
      ];

      const expectedCombinedFilter = {
        [Op.or]: [
          { owner_id: userId },
          { scope: MapScope.PUBLIC },
          { scope: MapScope.RESTRICTED },
          { scope: MapScope.PRIVATE },
        ],
      };

      vi.mocked(Report.findAndCountAll).mockResolvedValue({
        rows: mockReports,
        count: 15,
      } as any);

      const result = await listReportsService(
        filters,
        userId,
        userRoles,
        [],
        1,
        10,
        true
      );

      expect(Report.findAndCountAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        attributes: ['id', 'name'],
        include: [],
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 0,
      });
      expect(result).toEqual({
        reports: [
          { id: 'report-id-1', name: 'Report One' },
          { id: 'report-id-2', name: 'Report Two' },
        ],
        total: 15,
        page: 1,
        pageSize: 10,
      });
      expect(Instance.findAll).not.toHaveBeenCalled();
    });

    it('should return readOnly=false for technician who owns the report', async () => {
      const userId = 'user-1';
      const userRoles = [Roles.TECHNICIAN];
      const filters: FilterParams[] = [];

      const mockReports = [BASE_MOCK_REPORT_PUBLIC];

      const expectedCombinedFilter = {
        [Op.or]: [
          { owner_id: userId },
          { scope: MapScope.PUBLIC },
          { scope: MapScope.RESTRICTED },
          { scope: MapScope.PRIVATE },
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(
        filters,
        userId,
        userRoles,
        []
      ) as ReportResponseData[];

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        attributes: undefined,
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Map,
            as: 'map',
          },
        ],
      });

      expect(result).toHaveLength(1);
      expect(result[0].actions?.readOnly).toBe(false);
    });

    it('should return readOnly=true for technician who does not own a PUBLIC report', async () => {
      const userId = 'user-999';
      const userRoles = [Roles.TECHNICIAN];
      const filters: FilterParams[] = [];

      const mockReports = [BASE_MOCK_REPORT_PUBLIC];

      const expectedCombinedFilter = {
        [Op.or]: [
          { owner_id: userId },
          { scope: MapScope.PUBLIC },
          { scope: MapScope.RESTRICTED },
          { scope: MapScope.PRIVATE },
        ],
      };

      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(
        filters,
        userId,
        userRoles,
        []
      ) as ReportResponseData[];

      expect(Report.findAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        attributes: undefined,
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Map,
            as: 'map',
          },
        ],
      });

      expect(result).toHaveLength(1);
      expect(result[0].actions?.readOnly).toBe(true);
    });

    it('should return paginated response with actions field', async () => {
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];
      const filters: FilterParams[] = [];

      const mockReports = [BASE_MOCK_REPORT_PUBLIC];

      const expectedCombinedFilter = {
        [Op.or]: [
          { owner_id: userId },
          { scope: MapScope.PUBLIC },
          { scope: MapScope.RESTRICTED },
          { scope: MapScope.PRIVATE },
        ],
      };

      vi.mocked(Report.findAndCountAll).mockResolvedValue({
        rows: mockReports,
        count: 1,
      } as any);
      vi.mocked(Instance.findAll).mockResolvedValue([]);

      const result = await listReportsService(
        filters,
        userId,
        userRoles,
        [],
        1,
        10
      );

      expect(Report.findAndCountAll).toHaveBeenCalledWith({
        where: expectedCombinedFilter,
        attributes: undefined,
        order: [['updated_at', 'DESC']],
        include: [
          {
            model: Map,
            as: 'map',
          },
        ],
        limit: 10,
        offset: 0,
      });

      expect(result).toEqual({
        reports: expect.arrayContaining([
          expect.objectContaining({
            id: 'report-1',
            actions: expect.objectContaining({
              readOnly: false,
            }),
          }),
        ]),
        total: 1,
        page: 1,
        pageSize: 10,
      });
    });
  });

  describe('getReportsService', () => {
    it('should return reports for a specific map', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const userRoles = [Roles.ADMIN];

      vi.mocked(Report.findAll).mockResolvedValue([
        {
          dataValues: {
            id: 'report-1',
            name: 'Test Report',
            map_id: mapId,
            owner_id: userId,
          },
        },
      ] as any);

      const result = await getReportsService(mapId, userId, userRoles);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('report-1');
    });
  });

  describe('getReportByIdService', () => {
    it('should return a report by id', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      vi.mocked(Report.findOne).mockResolvedValue({
        dataValues: {
          id: reportId,
          name: 'Test Report',
          map_id: mapId,
          owner_id: userId,
        },
      } as any);

      const result = await getReportByIdService(mapId, reportId, userId);

      expect(result.id).toBe(reportId);
    });
  });

  describe('getReportWithMapAndPlotsByIdService', () => {
    it('should return report with map and plots data', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      vi.mocked(getMapByIdService).mockResolvedValue({
        id: mapId,
        name: 'Test Map',
        owner: 'user-123',
        scope: MapScope.PRIVATE,
        description: 'Test Description',
        style_url: 'style-url-uuid',
        map_image: 'base64imagestring',
        municipalities: [],
        layers: [],
        plots: [],
        actions: { readOnly: false, reports: false },
      } as any);
      vi.mocked(Report.findOne).mockResolvedValue({
        dataValues: {
          id: reportId,
          name: 'Test Report',
          map_id: mapId,
          layers: [],
          plots: [],
        },
      } as any);
      vi.mocked(Map.findByPk).mockResolvedValue({ dataValues: {} } as any);
      vi.mocked(MapDatalayer.findAll).mockResolvedValue([]);
      vi.mocked(MapPlot.findAll).mockResolvedValue([]);

      const result = await getReportWithMapAndPlotsByIdService(mapId, reportId);

      expect(result.id).toBe(reportId);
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
        scope: MapScope.PRIVATE,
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
        update: vi.fn().mockImplementation(function(this: any, data: any) {
          Object.assign(this.dataValues, data);
          return Promise.resolve(undefined);
        }),
        reload: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ id: 'layer-2', datalayer_id: 'datalayer-2' }];
      const mockMapPlots = [
        { dataValues: { id: 'plot-2' } },
        { dataValues: { id: 'plot-3' } },
      ];

      const calculateNextRunSpy = vi.spyOn(
        calculateNextRunModule,
        'calculateNextRun'
      );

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

      const secondFindOneCall = vi.mocked(Report.findOne).mock.calls[1]?.[0];
      expect(secondFindOneCall).toBeDefined();
      expect((secondFindOneCall?.where as any)?.[Op.and]).toHaveLength(2);
      expect((secondFindOneCall?.where as any)?.[Op.and]?.[1]).toEqual({
        map_id: mapId,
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

      const updateCall = existingReport.update.mock.calls[0][0];
      expect(updateCall).toEqual({
        name: updateData.name,
        description: updateData.description,
        scope: updateData.scope,
        layers: updateData.layers,
        plots: updateData.plots,
        frecuency: updateData.frecuency,
        next_run: updateCall?.next_run,
      });
      expect(updateCall?.next_run).toBeInstanceOf(Date);

      expect(calculateNextRunSpy).toHaveBeenCalledWith(
        updateData.frecuency,
        expect.any(Date),
        null,
        new Date('2025-01-01')
      );

      expect(updateAssetHandler).toHaveBeenCalledWith(
        updateData,
        existingReport.dataValues.id,
        userId,
        {
          ...existingReport.dataValues,
          layers: [{ id: 'datalayer-2' }],
          plots: [{ id: 'plot-2' }],
        },
        [
          { relationName: 'map_id', relationType: RelationType.CHILD },
          { relationName: 'layers', relationType: RelationType.USES },
          { relationName: 'plots', relationType: RelationType.USES },
        ]
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        {},
        {},
        mockTransaction,
        undefined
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
        scope: MapScope.PRIVATE,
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
        update: vi.fn().mockImplementation(function(this: any, data: any) {
          Object.assign(this.dataValues, data);
          return Promise.resolve(undefined);
        }),
        reload: vi.fn().mockResolvedValue(undefined),
      };

      const mockMapDataLayers = [{ id: 'layer-2', datalayer_id: 'datalayer-2' }];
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

      const updateCallNoChange = existingReport.update.mock.calls[0][0];
      expect(updateCallNoChange).toEqual({
        name: updateData.name,
        description: updateData.description,
        scope: updateData.scope,
        layers: updateData.layers,
        plots: updateData.plots,
        frecuency: updateData.frecuency,
        next_run: updateCallNoChange?.next_run,
      });
      expect(updateCallNoChange?.next_run).toBeInstanceOf(Date);
      expect(result).toEqual(existingReport);
    });

    it('should throw error when map is not found in update', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const updateData = {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: MapScope.PRIVATE,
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
        scope: MapScope.PRIVATE,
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
        scope: MapScope.PRIVATE,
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
        scope: MapScope.PRIVATE,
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
  });

  describe('deleteReportService', () => {
    it('should delete a report successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const mockMap = { id: mapId };
      const mockReport = {
        id: reportId,
        dataValues: { id: reportId, map_id: mapId },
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
      vi.mocked(removeParentLineage).mockResolvedValue(undefined);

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
      expect(deleteAssetHandler).toHaveBeenCalledWith(
        reportId,
        userId,
        mockReport.dataValues,
        [{ relationName: 'map_id', relationType: RelationType.CHILD }]
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        { deleted: true },
        {},
        mockTransaction
      );
      expect(removeParentLineage).toHaveBeenCalledWith(
        mapId,
        reportId,
        RelationType.PARENT,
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
      ).rejects.toThrow('User ID is required');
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

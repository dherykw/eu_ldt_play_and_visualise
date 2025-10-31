import { describe, expect, it, vi, beforeEach } from 'vitest';
import { Op } from 'sequelize';
import { Report } from '../../../src/models/report.model.js';
import { Map } from '../../../src/models/map.model.js';
import {
  createReportService,
  getReportsService,
  getReportByIdService,
  getReportByNameService,
  listReportsService,
} from '../../../src/services/report.service.js';
import { createAssetHandler } from '../../../src/utils/assetHelper.js';
import { insertAsset } from '../../../src/services/asset.service.js';
import { AssetsType, RelationType } from '../../../src/types/asset.type.js';
import { buildQuery } from '../../../src/utils/buildQueryFilter.js';
import { FilterParams } from '../../../src/types/filter.type.js';

vi.mock('../../../src/models/report.model.js');
vi.mock('../../../src/models/map.model.js');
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
        recurrence: 'weekly',
        template: 'template-123',
        content: {},
        configuration: {},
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
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
        content: { test: 'content' },
        configuration: { test: 'config' },
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: reportData.owner,
        dataValues: {
          id: 'report-123',
          ...reportData,
          map_id: mapId,
          owner_id: reportData.owner,
          content: reportData.content,
          configuration: reportData.configuration,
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

      const result = await createReportService(mapId, reportData);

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

      expect(Report.create).toHaveBeenCalledWith(
        {
          name: reportData.name,
          description: reportData.description,
          map_id: mapId,
          owner_id: reportData.owner,
          recurrence: reportData.recurrence,
          template: reportData.template,
          content: reportData.content,
          configuration: reportData.configuration,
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
        reportData.owner,
        mockReport.dataValues,
        mockReport.dataValues.id,
        AssetsType.REPORT
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockReport);
    });

    it('should throw error when mapId is missing', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      await expect(createReportService('', reportData)).rejects.toThrow(
        'Map ID is required'
      );
    });

    it('should throw error when request body is missing', async () => {
      await expect(createReportService('map-123', null as any)).rejects.toThrow(
        'Request body is required'
      );
    });

    it('should throw error when required fields are missing', async () => {
      const reportData = {
        name: 'Test Report',
      };

      await expect(
        createReportService('map-123', reportData as any)
      ).rejects.toThrow(
        'Missing required fields: name, description, owner, recurrence, and template are required'
      );
    });

    it('should throw error when map is not found', async () => {
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(createReportService('map-123', reportData)).rejects.toThrow(
        "Map with ID 'map-123' not found"
      );
    });

    it('should throw error when report name already exists in map', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      const mockMap = { id: mapId };
      const existingReport = { id: 'existing-report' };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(existingReport as any);

      await expect(createReportService(mapId, reportData)).rejects.toThrow(
        "A report with the name 'Test Report' already exists in this map"
      );
    });

    it('should rollback transaction on error', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      const mockMap = { id: mapId };
      const error = new Error('Database error');

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockRejectedValue(error);

      await expect(createReportService(mapId, reportData)).rejects.toThrow(
        'Database error'
      );
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should use default values for content and configuration when not provided', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      const mockMap = { id: mapId };
      const mockReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: reportData.owner,
        dataValues: {
          id: 'report-123',
          ...reportData,
          map_id: mapId,
          owner_id: reportData.owner,
        },
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);
      vi.mocked(Report.create).mockResolvedValue(mockReport as any);
      vi.mocked(createAssetHandler).mockResolvedValue({} as any);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      await createReportService(mapId, reportData);

      expect(Report.create).toHaveBeenCalledWith(
        expect.objectContaining({
          content: {},
          configuration: {},
        }),
        { transaction: mockTransaction }
      );
    });
  });

  describe('listReportsService', () => {
    it('should list reports with filters successfully', async () => {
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
          recurrence: 'weekly',
          template: 'template-1',
          content: {},
          configuration: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'report-2',
          name: 'Test Report',
          description: 'Description 2',
          owner_id: 'user-2',
          map_id: 'map-1',
          recurrence: 'monthly',
          template: 'template-2',
          content: {},
          configuration: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockFilterResult = { name: 'Test Report' };

      vi.mocked(buildQuery).mockReturnValue(mockFilterResult);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await listReportsService(filters);

      expect(buildQuery).toHaveBeenCalledWith(filters, Report);
      expect(Report.findAll).toHaveBeenCalledWith({
        where: mockFilterResult,
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        id: 'report-1',
        name: 'Test Report',
        description: 'Description 1',
        owner: 'user-1',
        map: 'map-1',
        recurrence: 'weekly',
        template: 'template-1',
        instances: [],
      });
      expect(result[1]).toMatchObject({
        id: 'report-2',
        name: 'Test Report',
        description: 'Description 2',
        owner: 'user-2',
        map: 'map-1',
        recurrence: 'monthly',
        template: 'template-2',
        instances: [],
      });
    });

    it('should return empty array when no reports found', async () => {
      const filters: FilterParams[] = [
        { field: 'name', op: 'equals', value: 'Non-existent' },
      ];

      vi.mocked(buildQuery).mockReturnValue({ name: 'Non-existent' });
      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await listReportsService(filters);

      expect(result).toEqual([]);
    });
  });

  describe('getReportsService', () => {
    it('should get all reports for a map successfully', async () => {
      const mapId = 'map-123';
      const mockMap = { id: mapId };

      const mockReports = [
        {
          id: 'report-1',
          name: 'Report 1',
          description: 'Description 1',
          owner_id: 'user-1',
          map_id: 'map-123',
          recurrence: 'weekly',
          template: 'template-1',
          content: {},
          configuration: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'report-2',
          name: 'Report 2',
          description: 'Description 2',
          owner_id: 'user-2',
          map_id: 'map-123',
          recurrence: 'monthly',
          template: 'template-2',
          content: {},
          configuration: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

      const result = await getReportsService(mapId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
        },
        order: [['createdAt', 'DESC']],
      });

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        id: 'report-1',
        name: 'Report 1',
        description: 'Description 1',
        owner: 'user-1',
        map: 'map-123',
        recurrence: 'weekly',
        template: 'template-1',
        instances: [],
      });
      expect(result[1]).toMatchObject({
        id: 'report-2',
        name: 'Report 2',
        description: 'Description 2',
        owner: 'user-2',
        map: 'map-123',
        recurrence: 'monthly',
        template: 'template-2',
        instances: [],
      });
    });

    it('should throw error when mapId is missing', async () => {
      await expect(getReportsService('')).rejects.toThrow('Map ID is required');
    });

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(getReportsService('map-123')).rejects.toThrow(
        "Map with ID 'map-123' not found"
      );
    });

    it('should return empty array when no reports found for map', async () => {
      const mapId = 'map-123';
      const mockMap = { id: mapId };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAll).mockResolvedValue([]);

      const result = await getReportsService(mapId);

      expect(result).toEqual([]);
    });
  });

  describe('getReportByIdService', () => {
    it('should get report by id successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const mockMap = { id: mapId };
      const mockReport = {
        id: reportId,
        name: 'Test Report',
        map_id: mapId,
        description: 'Test Description',
        owner_id: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
        content: {},
        configuration: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

      const result = await getReportByIdService(mapId, reportId);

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
        map: mapId,
        recurrence: 'weekly',
        template: 'template-123',
        instances: [],
      });
    });

    it('should throw error when mapId is missing', async () => {
      await expect(getReportByIdService('', 'report-123')).rejects.toThrow(
        'Map ID is required'
      );
    });

    it('should throw error when reportId is missing', async () => {
      await expect(getReportByIdService('map-123', '')).rejects.toThrow(
        'Report ID is required'
      );
    });

    it('should throw error when map is not found', async () => {
      vi.mocked(Map.findByPk).mockResolvedValue(null);

      await expect(
        getReportByIdService('map-123', 'report-123')
      ).rejects.toThrow("Map with ID 'map-123' not found");
    });

    it('should throw error when report is not found', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const mockMap = { id: mapId };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(null);

      await expect(getReportByIdService(mapId, reportId)).rejects.toThrow(
        "Report with ID 'report-123' not found for map 'map-123'"
      );
    });
  });
});

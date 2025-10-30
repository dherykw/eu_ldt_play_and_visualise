import { describe, expect, it, vi, beforeEach } from 'vitest';
import { Report } from '../../../src/models/report.model.js';
import { Map } from '../../../src/models/map.model.js';
import {
  createReportService,
  getReportsService,
  getReportByIdService,
} from '../../../src/services/report.service.js';
import { createAssetHandler } from '../../../src/utils/assetHelper.js';
import { insertAsset } from '../../../src/services/asset.service.js';
import { toReportResponse } from '../../../src/utils/report.mapper.js';
import { ReportListResponse } from '../../../src/types/report.types.js';
import { AssetsType, RelationType } from '../../../src/types/asset.type.js';

vi.mock('../../../src/models/report.model.js');
vi.mock('../../../src/models/map.model.js');
vi.mock('../../../src/utils/assetHelper.js');
vi.mock('../../../src/services/asset.service.js');
vi.mock('../../../src/utils/report.mapper.js');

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
      expect(Report.findOne).toHaveBeenCalledWith({
        where: {
          name: reportData.name,
          map_id: mapId,
        },
      });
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

  describe('getReportsService', () => {
    it('should get reports with pagination successfully', async () => {
      const mapId = 'map-123';
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC' as const,
      };

      const mockMap = { id: mapId };
      const mockReports = [
        { id: 'report-1', name: 'Report 1' },
        { id: 'report-2', name: 'Report 2' },
      ];

      const findAndCountAllResult = {
        rows: mockReports as any,
        count: 2,
      } as any;

      const mockReportResponses: ReportListResponse[] = [
        {
          id: 'report-1',
          name: 'Report 1',
          description: 'Description 1',
          owner: 'user-1',
          map: 'map-1',
          recurrence: 'weekly',
          template: 'template-1',
          instances: [],
        },
        {
          id: 'report-2',
          name: 'Report 2',
          description: 'Description 2',
          owner: 'user-2',
          map: 'map-1',
          recurrence: 'monthly',
          template: 'template-2',
          instances: [],
        },
      ];

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAndCountAll).mockResolvedValue(
        findAndCountAllResult
      );
      vi.mocked(toReportResponse)
        .mockReturnValueOnce(mockReportResponses[0])
        .mockReturnValueOnce(mockReportResponses[1]);

      const result = await getReportsService(mapId, query);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findAndCountAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
        },
        limit: 10,
        offset: 0,
        order: [['name', 'ASC']],
      });
      expect(toReportResponse).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        reports: mockReportResponses,
        total: 2,
      });
    });

    it('should use default pagination values when not provided', async () => {
      const mapId = 'map-123';
      const mockMap = { id: mapId };
      const mockReports = [{ id: 'report-1', name: 'Report 1' }];

      const findAndCountAllResult = {
        rows: mockReports as any,
        count: 1,
      } as any;

      const mockReportResponse: ReportListResponse = {
        id: 'report-1',
        name: 'Report 1',
        description: 'Description 1',
        owner: 'user-1',
        map: 'map-1',
        recurrence: 'weekly',
        template: 'template-1',
        instances: [],
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findAndCountAll).mockResolvedValue(
        findAndCountAllResult
      );
      vi.mocked(toReportResponse).mockReturnValue(mockReportResponse);

      await getReportsService(mapId);

      expect(Report.findAndCountAll).toHaveBeenCalledWith({
        where: {
          map_id: mapId,
        },
        limit: 10,
        offset: 0,
        order: [['createdAt', 'DESC']],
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
  });

  describe('getReportByIdService', () => {
    it('should get report by id successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const mockMap = { id: mapId };
      const mockReport = { id: reportId, name: 'Test Report', map_id: mapId };
      const mockReportResponse: ReportListResponse = {
        id: reportId,
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        map: mapId,
        recurrence: 'weekly',
        template: 'template-123',
        instances: [],
      };

      vi.mocked(Map.findByPk).mockResolvedValue(mockMap as any);
      vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);
      vi.mocked(toReportResponse).mockReturnValue(mockReportResponse);

      const result = await getReportByIdService(mapId, reportId);

      expect(Map.findByPk).toHaveBeenCalledWith(mapId);
      expect(Report.findOne).toHaveBeenCalledWith({
        where: {
          id: reportId,
          map_id: mapId,
        },
      });
      expect(toReportResponse).toHaveBeenCalledWith(mockReport);
      expect(result).toEqual(mockReportResponse);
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

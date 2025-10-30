/* eslint-disable no-await-in-loop */
/* eslint-disable no-restricted-syntax */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import {
  createReport,
  getReports,
  getReportById,
} from '../../../src/controllers/report.controller.js';
import {
  createReportService,
  getReportsService,
  getReportByIdService,
} from '../../../src/services/report.service.js';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse.js';
import { toReportResponse } from '../../../src/utils/report.mapper.js';
import {
  CreateReportSuccessResponse,
  ReportListResponse,
  ReportListQuery,
} from '../../../src/types/report.types.js';

vi.mock('../../../src/services/report.service.js');
vi.mock('../../../src/utils/sanitizeResponse.js');
vi.mock('../../../src/utils/report.mapper.js');

describe('Report Controller', () => {
  let mockReply: Partial<FastifyReply>;

  beforeEach(() => {
    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      header: vi.fn().mockReturnThis(),
    };

    vi.clearAllMocks();
  });

  describe('createReport', () => {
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

      const createdReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: 'user-123',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const expectedResponse: CreateReportSuccessResponse = {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        map: mapId,
        recurrence: 'weekly',
        template: 'template-123',
        instances: [],
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      vi.mocked(createReportService).mockResolvedValue(createdReport);
      vi.mocked(toReportResponse).mockReturnValue(expectedResponse);
      vi.mocked(sanitizeResponse).mockReturnValue(expectedResponse);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(createReportService).toHaveBeenCalledWith(mapId, reportData);
      expect(toReportResponse).toHaveBeenCalledWith(createdReport);
      expect(sanitizeResponse).toHaveBeenCalledWith(expectedResponse);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_CREATED
      );
      expect(mockReply.send).toHaveBeenCalledWith(expectedResponse);
    });

    it('should return error when mapId is missing', async () => {
      const createReportRequest = {
        params: {},
        body: {
          name: 'Test Report',
          description: 'Test Description',
          owner: 'user-123',
          recurrence: 'weekly',
          template: 'template-123',
        },
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: any;
      }>;

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Map ID is required',
      });
    });

    it('should return error when request body is missing', async () => {
      const mapId = 'map-123';
      const createReportRequest = {
        params: { mapId },
        body: null,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: any;
      }>;

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Request body is required',
      });
    });

    it('should handle service errors with specific error messages', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      const errorMessages = [
        'Map ID is required',
        'Request body is required',
        'Missing required fields',
        'not found',
      ];

      for (const errorMessage of errorMessages) {
        const error = new Error(errorMessage);
        vi.mocked(createReportService).mockRejectedValue(error);

        await createReport(createReportRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error creating report',
          details: errorMessage,
        });
      }
    });

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      const error = new Error('Some generic error');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
      });
    });

    it('should handle non-Error exceptions (string)', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      vi.mocked(createReportService).mockRejectedValue('String error');

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
      });
    });

    it('should handle non-Error exceptions (unknown type)', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      vi.mocked(createReportService).mockRejectedValue({ unexpected: true });

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
      });
    });
  });

  describe('getReports', () => {
    it('should get reports successfully', async () => {
      const mapId = 'map-123';
      const query: ReportListQuery = {
        page: 1,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
      };

      const reports: ReportListResponse[] = [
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
      const total = 2;

      const getReportsRequest = {
        params: { mapId },
        query,
      } as FastifyRequest<{
        Params: { mapId: string };
        Querystring: ReportListQuery;
      }>;

      vi.mocked(getReportsService).mockResolvedValue({ reports, total });
      vi.mocked(sanitizeResponse).mockImplementation((data) => data);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(getReportsService).toHaveBeenCalledWith(mapId, query);
      expect(mockReply.header).toHaveBeenCalledWith('X-Total-Count', '2');
      expect(mockReply.header).toHaveBeenCalledWith('X-Page', '1');
      expect(mockReply.header).toHaveBeenCalledWith('X-Limit', '10');
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(reports);
    });

    it('should return error when mapId is missing', async () => {
      const getReportsRequest = {
        params: {},
        query: {},
      } as FastifyRequest<{
        Params: { mapId: string };
        Querystring: ReportListQuery;
      }>;

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'Map ID is required',
      });
    });

    it('should use default pagination values', async () => {
      const mapId = 'map-123';
      const query: ReportListQuery = {};

      const getReportsRequest = {
        params: { mapId },
        query,
      } as FastifyRequest<{
        Params: { mapId: string };
        Querystring: ReportListQuery;
      }>;

      const reports: ReportListResponse[] = [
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
      ];
      const total = 1;

      vi.mocked(getReportsService).mockResolvedValue({ reports, total });
      vi.mocked(sanitizeResponse).mockImplementation((data) => data);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.header).toHaveBeenCalledWith('X-Page', '1');
      expect(mockReply.header).toHaveBeenCalledWith('X-Limit', '10');
    });

    it('should handle service errors with specific error messages', async () => {
      const mapId = 'map-123';
      const query: ReportListQuery = {};

      const getReportsRequest = {
        params: { mapId },
        query,
      } as FastifyRequest<{
        Params: { mapId: string };
        Querystring: ReportListQuery;
      }>;

      const error = new Error('Map ID is required');
      vi.mocked(getReportsService).mockRejectedValue(error);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'Map ID is required',
      });
    });

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const query: ReportListQuery = {};

      const getReportsRequest = {
        params: { mapId },
        query,
      } as FastifyRequest<{
        Params: { mapId: string };
        Querystring: ReportListQuery;
      }>;

      const error = new Error('Some generic error');
      vi.mocked(getReportsService).mockRejectedValue(error);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
      });
    });

    it('should handle non-Error exceptions (unknown type)', async () => {
      const mapId = 'map-123';
      const query: ReportListQuery = {};
      const getReportsRequest = {
        params: { mapId },
        query,
      } as FastifyRequest<{
        Params: { mapId: string };
        Querystring: ReportListQuery;
      }>;

      vi.mocked(getReportsService).mockRejectedValue(42);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
      });
    });
  });

  describe('getReportById', () => {
    it('should get report by id successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const report: ReportListResponse = {
        id: reportId,
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        map: mapId,
        recurrence: 'weekly',
        template: 'template-123',
        instances: [],
      };

      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      vi.mocked(getReportByIdService).mockResolvedValue(report);
      vi.mocked(sanitizeResponse).mockImplementation((data) => data);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(getReportByIdService).toHaveBeenCalledWith(mapId, reportId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(report);
    });

    it('should return error when mapId is missing', async () => {
      const reportId = 'report-123';
      const getReportByIdRequest = {
        params: { reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Map ID is required',
      });
    });

    it('should return error when reportId is missing', async () => {
      const mapId = 'map-123';
      const getReportByIdRequest = {
        params: { mapId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Report ID is required',
      });
    });

    it('should handle service errors with specific error messages', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      const errorMessages = [
        'Map ID is required',
        'Report ID is required',
        'not found',
      ];

      for (const errorMessage of errorMessages) {
        const error = new Error(errorMessage);
        vi.mocked(getReportByIdService).mockRejectedValue(error);

        await getReportById(getReportByIdRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error fetching report',
          details: errorMessage,
        });
      }
    });

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      const error = new Error('Some generic error');
      vi.mocked(getReportByIdService).mockRejectedValue(error);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
      });
    });

    it('should handle non-Error exceptions (unknown type)', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      vi.mocked(getReportByIdService).mockRejectedValue({ unexpected: true });

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
      });
    });
  });
});

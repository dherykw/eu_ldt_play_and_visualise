import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import {
  createReport,
  getReports,
  getReportById,
  getReportByName,
  listReports,
} from '../../../src/controllers/report.controller.js';
import {
  createReportService,
  getReportsService,
  getReportByIdService,
  getReportByNameService,
  listReportsService,
} from '../../../src/services/report.service.js';

vi.mock('../../../src/services/report.service.js');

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

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      vi.mocked(createReportService).mockResolvedValue(createdReport);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(createReportService).toHaveBeenCalledWith(mapId, reportData);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_CREATED
      );

      expect(mockReply.send).toHaveBeenCalled();
      const sendCall = vi.mocked(mockReply.send!).mock.calls[0][0];

      expect(sendCall).toMatchObject({
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        map: mapId,
        recurrence: 'weekly',
        template: 'template-123',
        instances: [],
      });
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
        'already exists',
      ];

      await Promise.all(
        errorMessages.map(async (errorMessage) => {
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
        })
      );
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

      const reports = [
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

      const getReportsRequest = {
        params: { mapId },
      } as FastifyRequest<{
        Params: { mapId: string };
      }>;

      vi.mocked(getReportsService).mockResolvedValue(reports);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(getReportsService).toHaveBeenCalledWith(mapId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );

      expect(mockReply.send).toHaveBeenCalledWith(reports);
    });

    it('should return error when mapId is missing', async () => {
      const getReportsRequest = {
        params: {},
      } as FastifyRequest<{
        Params: { mapId: string };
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

    it('should handle service errors with specific error messages', async () => {
      const mapId = 'map-123';

      const getReportsRequest = {
        params: { mapId },
      } as FastifyRequest<{
        Params: { mapId: string };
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

      const getReportsRequest = {
        params: { mapId },
      } as FastifyRequest<{
        Params: { mapId: string };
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
      const getReportsRequest = {
        params: { mapId },
      } as FastifyRequest<{
        Params: { mapId: string };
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

  describe('getReportByName', () => {
    it('should get report by name successfully', async () => {
      const mapId = 'map-123';
      const name = 'Test Report';

      const reportModel = {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: mapId,
        recurrence: 'weekly',
        template: 'template-123',
        content: {},
        configuration: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const expectedReportResponse = {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        map: mapId,
        recurrence: 'weekly',
        template: 'template-123',
        instances: [],
      };

      const getReportByNameRequest = {
        params: { mapId, name },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      vi.mocked(getReportByNameService).mockResolvedValue(reportModel as any);

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(getReportByNameService).toHaveBeenCalledWith(name, mapId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );

      expect(mockReply.send).toHaveBeenCalledWith([expectedReportResponse]);
    });

    it('should return empty array when report not found', async () => {
      const mapId = 'map-123';
      const name = 'NonExistent Report';

      const getReportByNameRequest = {
        params: { mapId, name },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      vi.mocked(getReportByNameService).mockResolvedValue(null);

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(getReportByNameService).toHaveBeenCalledWith(name, mapId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith([]);
    });

    it('should return error when mapId is missing', async () => {
      const name = 'Test Report';

      const getReportByNameRequest = {
        params: { name },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Map ID is required',
      });
    });

    it('should return error when name is missing', async () => {
      const mapId = 'map-123';

      const getReportByNameRequest = {
        params: { mapId },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Name is required',
      });
    });

    it('should handle service errors with specific error message', async () => {
      const mapId = 'map-123';
      const name = 'Test Report';

      const getReportByNameRequest = {
        params: { mapId, name },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      const error = new Error('Name and Map ID are required');
      vi.mocked(getReportByNameService).mockRejectedValue(error);

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report by name',
        details: 'Name and Map ID are required',
      });
    });

    it('should handle generic service errors for getReportByName', async () => {
      const mapId = 'map-123';
      const name = 'Test Report';

      const getReportByNameRequest = {
        params: { mapId, name },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      const error = new Error('Some other database error');
      vi.mocked(getReportByNameService).mockRejectedValue(error);

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error retrieving report by name',
      });
    });

    it('should handle non-Error exceptions for getReportByName', async () => {
      const mapId = 'map-123';
      const name = 'Test Report';

      const getReportByNameRequest = {
        params: { mapId, name },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      vi.mocked(getReportByNameService).mockRejectedValue(
        'Database connection failed'
      );

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error retrieving report by name',
      });
    });
  });

  describe('getReportById', () => {
    it('should get report by id successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      const expectedReportResponse = {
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

      vi.mocked(getReportByIdService).mockResolvedValue(expectedReportResponse);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(getReportByIdService).toHaveBeenCalledWith(mapId, reportId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );

      expect(mockReply.send).toHaveBeenCalledWith(expectedReportResponse);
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

      await Promise.all(
        errorMessages.map(async (errorMessage) => {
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
        })
      );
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

  describe('listReports', () => {
    it('should list reports with filters successfully', async () => {
      const filters = [{ field: 'name', op: 'equals', value: 'Test Report' }];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner: 'user-1',
          map: 'map-1',
          recurrence: 'weekly',
          template: 'template-1',
          instances: [],
        },
      ];

      const listReportsRequest = {
        query: { filters: JSON.stringify(filters) },
      } as FastifyRequest<{
        Querystring: { filters?: string };
      }>;

      vi.mocked(listReportsService).mockResolvedValue(mockReports);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(listReportsService).toHaveBeenCalledWith(filters);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(mockReports);
    });

    it('should handle invalid filters format', async () => {
      const listReportsRequest = {
        query: { filters: 'invalid-json' },
      } as FastifyRequest<{
        Querystring: { filters?: string };
      }>;

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'Invalid filters format',
      });
    });

    it('should handle service errors', async () => {
      const filters = [{ field: 'name', op: 'equals', value: 'Test Report' }];

      const listReportsRequest = {
        query: { filters: JSON.stringify(filters) },
      } as FastifyRequest<{
        Querystring: { filters?: string };
      }>;

      vi.mocked(listReportsService).mockRejectedValue(
        new Error('Service error')
      );

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
      });
    });

    it('should work without filters', async () => {
      const listReportsRequest = {
        query: {},
      } as FastifyRequest<{
        Querystring: { filters?: string };
      }>;

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          owner: 'user-1',
          map: 'map-1',
          recurrence: 'weekly',
          template: 'template-1',
          instances: [],
        },
      ];

      vi.mocked(listReportsService).mockResolvedValue(mockReports);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(listReportsService).toHaveBeenCalledWith([]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(mockReports);
    });
  });
});

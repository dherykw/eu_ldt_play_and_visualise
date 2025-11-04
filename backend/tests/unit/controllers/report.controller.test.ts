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
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse.js';
import { toReportResponse } from '../../../src/utils/report.mapper.js';
import { MapScope } from '../../../src/types/map.types.js';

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

    vi.mocked(sanitizeResponse).mockImplementation((data) => data);
    vi.clearAllMocks();
  });

  describe('createReport', () => {
    it('should create a report successfully', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
        plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
        frecuency: 'weekly',
      };

      const createdReport = {
        id: 'report-123',
        ...reportData,
        map_id: mapId,
        owner_id: 'user-123',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const expectedResponse = {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [{ id: 'layer-1', configuration: { key: 'value' } }],
        plots: [{ id: 'plot-1', configuration: { key: 'value' } }],
        frecuency: 'weekly',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      vi.mocked(createReportService).mockResolvedValue(createdReport as any);
      vi.mocked(toReportResponse).mockReturnValue(expectedResponse);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(createReportService).toHaveBeenCalledWith(mapId, reportData);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_CREATED
      );

      expect(mockReply.send).toHaveBeenCalled();
      const sendCall = vi.mocked(mockReply.send!).mock.calls[0][0];

      expect(sendCall).toMatchObject(expectedResponse);
    });

    it('should return error when mapId is missing', async () => {
      const createReportRequest = {
        params: {},
        body: {
          name: 'Test Report',
          description: 'Test Description',
          owner: 'user-123',
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'weekly',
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

    it('should handle "Map ID is required" service error', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      const error = new Error('Map ID is required');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Map ID is required',
      });
    });

    it('should handle "Body and MapId are required" service error', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      const error = new Error('Body and MapId are required');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Body and MapId are required',
      });
    });

    it('should handle "Missing required fields" service error', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      const error = new Error('Missing required fields');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Missing required fields',
      });
    });

    it('should handle "not found" service error', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      const error = new Error('not found');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'not found',
      });
    });

    it('should handle "already exists" service error', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const createReportRequest = {
        params: { mapId },
        body: reportData,
      } as FastifyRequest<{
        Params: { mapId: string };
        Body: typeof reportData;
      }>;

      const error = new Error('already exists');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'already exists',
      });
    });

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const reportData = {
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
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
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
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
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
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
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      const getReportsRequest = {
        params: { mapId },
      } as FastifyRequest<{
        Params: { mapId: string };
      }>;

      vi.mocked(getReportsService).mockResolvedValue(reports as any);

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

      const error = new Error('MapId is required');
      vi.mocked(getReportsService).mockRejectedValue(error);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'MapId is required',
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
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const expectedReportResponse = {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const getReportByNameRequest = {
        params: { mapId, name },
      } as FastifyRequest<{
        Params: { mapId: string; name: string };
      }>;

      vi.mocked(getReportByNameService).mockResolvedValue(reportModel as any);
      vi.mocked(toReportResponse).mockReturnValue(expectedReportResponse);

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
        scope: 'PUBLIC' as MapScope,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      vi.mocked(getReportByIdService).mockResolvedValue(
        expectedReportResponse as any
      );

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

    it('should handle "MapId is required" service error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      const error = new Error('MapId is required');
      vi.mocked(getReportByIdService).mockRejectedValue(error);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'MapId is required',
      });
    });

    it('should handle "ReportId is required" service error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      const error = new Error('ReportId is required');
      vi.mocked(getReportByIdService).mockRejectedValue(error);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'ReportId is required',
      });
    });

    it('should handle "not found" service error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const getReportByIdRequest = {
        params: { mapId, reportId },
      } as FastifyRequest<{
        Params: { mapId: string; reportId: string };
      }>;

      const error = new Error('not found');
      vi.mocked(getReportByIdService).mockRejectedValue(error);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'not found',
      });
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
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      const listReportsRequest = {
        query: { filters: JSON.stringify(filters) },
      } as FastifyRequest<{
        Querystring: { filters?: string };
      }>;

      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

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
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
          scope: 'PUBLIC' as MapScope,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(listReportsService).toHaveBeenCalledWith([]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(mockReports);
    });
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FastifyReply, FastifyRequest, RouteGenericInterface } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import {
  createReport,
  getReports,
  getReportById,
  getReportByName,
  listReports,
  getReportFile,
  updateReport,
  deleteReport,
} from '../../../src/controllers/report.controller.js';
import {
  createReportService,
  getReportsService,
  getReportByNameService,
  listReportsService,
  updateReportService,
  deleteReportService,
  getReportDataById,
  getAllReportsData,
  validateReportAccess,
  validateMapAccess,
} from '../../../src/services/report.service.js';
import { generateReportFileService } from '../../../src/services/report-file.service.js';
import { MapScope } from '../../../src/types/map.types.js';
import { authProvider } from '../../../src/providers/provider-resolver.js';
import { FilterRoute } from '../../../src/types/filter.type.js';
import { ReportBody } from '../../../src/types/report.types.js';
import { Roles } from '../../../src/types/roles.enum.js';
import { VALID_TOKEN_MOCK, INVALID_ACCESS_TOKEN } from '../../constants.js';

vi.mock('../../../src/services/report.service.js', () => ({
  createReportService: vi.fn(),
  getReportsService: vi.fn(),
  getReportByIdService: vi.fn(),
  getReportByNameService: vi.fn(),
  listReportsService: vi.fn(),
  updateReportService: vi.fn(),
  deleteReportService: vi.fn(),
  getReportDataById: vi.fn(),
  getAllReportsData: vi.fn(),
  validateReportAccess: vi.fn(),
  validateMapAccess: vi.fn(),
}));
vi.mock('../../../src/services/report-file.service.js');
vi.mock('../../../src/providers/provider-resolver.js');

const VALID_TOKEN = VALID_TOKEN_MOCK;
const INVALID_TOKEN = INVALID_ACCESS_TOKEN;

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

  const createMockRequest = <T extends RouteGenericInterface = any>(
    overrides: Partial<FastifyRequest<T>> & { cookies?: any } = {}
  ) => {
    const { cookies, ...restOverrides } = overrides;
    return {
      id: 'test-request-id',
      params: {},
      body: undefined,
      query: {},
      headers: {},
      cookies: cookies ?? {},
      url: '/test',
      method: 'GET',
      ip: '127.0.0.1',
      hostname: 'localhost',
      protocol: 'http',
      ...restOverrides,
    } as unknown as FastifyRequest<T>;
  };

  const mockReportData: ReportBody = {
    name: 'Test Report',
    description: 'Test Description',
    scope: MapScope.PUBLIC,
    layers: ['layer-1'],
    plots: ['plot-1'],
    frecuency: 'weekly',
  };

  const mockCreatedReport = {
    id: 'report-123',
    ...mockReportData,
    map_id: 'map-123',
    owner_id: 'user-123',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  describe('createReport', () => {
    it('should create a report successfully', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(createReportService).mockResolvedValue(
        mockCreatedReport as any
      );

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(createReportService).toHaveBeenCalledWith(
        mapId,
        mockReportData,
        userId
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_CREATED
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return error when mapId is missing', async () => {
      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId: '' },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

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
      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: undefined,
        cookies: { access_token: VALID_TOKEN },
      });

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Request body is required',
      });
    });

    it('should return error when request body is empty object', async () => {
      const mapId = 'map-123';
      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: {} as ReportBody,
        cookies: { access_token: VALID_TOKEN },
      });

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Request body is required',
      });
    });

    it('should handle authentication failure', async () => {
      const mapId = 'map-123';

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: INVALID_TOKEN },
      });

      const error = new Error('Failed to fetch user info');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Authentication failed - please login again',
      });
    });

    const createReportErrorCasesWithDetails = [
      {
        error: new Error('Map ID is required'),
        description: 'Map ID is required',
      },
      {
        error: new Error('Owner ID is required'),
        description: 'Owner ID is required',
      },
      {
        error: new Error('Invalid layer keys'),
        description: 'Invalid layer keys',
      },
      { error: new Error('Invalid plot IDs'), description: 'Invalid plot IDs' },
      {
        error: new Error('Missing required fields'),
        description: 'Missing required fields',
      },
      { error: new Error('not found'), description: 'not found' },
      { error: new Error('already exists'), description: 'already exists' },
    ];

    it.each(createReportErrorCasesWithDetails)(
      'should handle "$description" service error',
      async ({ error }) => {
        const mapId = 'map-123';
        const userId = 'user-123';

        const createReportRequest = createMockRequest<{
          Params: { mapId: string };
          Body: ReportBody;
        }>({
          params: { mapId },
          body: mockReportData,
          cookies: { access_token: VALID_TOKEN },
        });

        vi.mocked(authProvider.getUserInfo).mockResolvedValue({
          userInfo: { sub: userId },
        } as any);
        vi.mocked(createReportService).mockRejectedValue(error);

        await createReport(createReportRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error creating report',
          details: error.message,
        });
      }
    );

    const createReportErrorCasesWithoutDetails = [
      {
        error: new Error('Body and MapId are required'),
        description: 'Body and MapId are required',
      },
    ];

    it.each(createReportErrorCasesWithoutDetails)(
      'should handle "$description" service error',
      async ({ error }) => {
        const mapId = 'map-123';
        const userId = 'user-123';

        const createReportRequest = createMockRequest<{
          Params: { mapId: string };
          Body: ReportBody;
        }>({
          params: { mapId },
          body: mockReportData,
          cookies: { access_token: VALID_TOKEN },
        });

        vi.mocked(authProvider.getUserInfo).mockResolvedValue({
          userInfo: { sub: userId },
        } as any);
        vi.mocked(createReportService).mockRejectedValue(error);

        await createReport(createReportRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error creating report',
        });
      }
    );

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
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
      const userId = 'user-123';

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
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
      const userId = 'user-123';

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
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
      const userId = 'user-123';

      const reports = [
        {
          id: 'report-1',
          name: 'Report 1',
          description: 'Description 1',
          scope: MapScope.PUBLIC,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockMap = { scope_type: 'PUBLIC', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getAllReportsData).mockResolvedValue({
        reports: [],
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(getReportsService).mockResolvedValue(reports as any);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getAllReportsData).toHaveBeenCalledWith(mapId);
      expect(validateMapAccess).toHaveBeenCalledWith(mockMap, userId);
      expect(getReportsService).toHaveBeenCalledWith(mapId, userId, [
        Roles.ADMIN,
      ]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 when user cannot access private map reports', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockMap = { scope_type: 'PRIVATE', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getAllReportsData).mockResolvedValue({
        reports: [],
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(false);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(validateMapAccess).toHaveBeenCalledWith(mockMap, userId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'Forbidden access to private map reports',
      });
    });

    it('should return error when mapId is missing', async () => {
      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId: '' },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'Map ID is required',
      });
    });

    const getReportsErrorCasesWithoutDetails = [
      {
        error: new Error('MapId is required'),
        description: 'MapId is required',
      },
    ];

    it.each(getReportsErrorCasesWithoutDetails)(
      'should handle "$description" service error',
      async ({ error }) => {
        const mapId = 'map-123';
        const userId = 'user-123';

        const getReportsRequest = createMockRequest<{
          Params: { mapId: string };
        }>({
          params: { mapId },
          cookies: { access_token: VALID_TOKEN_MOCK },
        });

        vi.mocked(authProvider.getUserInfo).mockResolvedValue({
          userInfo: { sub: userId },
        } as any);
        vi.mocked(getAllReportsData).mockRejectedValue(error);

        await getReports(getReportsRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error fetching report',
        });
      }
    );

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('Some generic error');
      vi.mocked(getAllReportsData).mockRejectedValue(error);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
      });
    });

    it('should handle non-Error exceptions (unknown type)', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(getAllReportsData).mockRejectedValue(42);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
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
        scope: MapScope.PUBLIC,
        layers: [],
        plots: [],
        frecuency: 'weekly',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId, name },
      });

      vi.mocked(getReportByNameService).mockResolvedValue(reportModel as any);

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(getReportByNameService).toHaveBeenCalledWith(name, mapId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return empty array when report not found', async () => {
      const mapId = 'map-123';
      const name = 'NonExistent Report';

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId, name },
      });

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

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId: '', name },
      });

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

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId, name: '' },
      });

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

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId, name },
      });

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

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId, name },
      });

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

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId, name },
      });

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
      const userId = 'user-123';

      const expectedReport = {
        id: reportId,
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
        layers: [],
        plots: [],
        frecuency: 'weekly',
      };

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = { dataValues: expectedReport };
      const mockMap = { scope_type: 'PUBLIC', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportDataById).toHaveBeenCalledWith(mapId, reportId);
      expect(validateMapAccess).toHaveBeenCalledWith(mockMap, userId);
      expect(validateReportAccess).toHaveBeenCalledWith(mockReport, userId, [
        Roles.ADMIN,
      ]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 when user cannot access private map', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.PRIVATE,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PRIVATE', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(false);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(validateMapAccess).toHaveBeenCalledWith(mockMap, userId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Forbidden access to private map report',
      });
    });

    it('should return 403 when user cannot access restricted report', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.RESTRICTED,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PUBLIC', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(false);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(validateMapAccess).toHaveBeenCalledWith(mockMap, userId);
      expect(validateReportAccess).toHaveBeenCalledWith(mockReport, userId, [
        Roles.USER,
      ]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Forbidden access to report',
      });
    });

    it('should return 403 when user cannot access private report', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.PRIVATE,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PUBLIC', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(false);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(validateReportAccess).toHaveBeenCalledWith(mockReport, userId, [
        Roles.USER,
      ]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Forbidden access to report',
      });
    });

    it('should return error when mapId is missing', async () => {
      const reportId = 'report-123';

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: '', reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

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

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId: '' },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Report ID is required',
      });
    });

    const getReportByIdErrorCasesWithoutDetails = [
      {
        error: new Error('MapId is required'),
        description: 'MapId is required',
      },
      {
        error: new Error('ReportId is required'),
        description: 'ReportId is required',
      },
    ];

    it.each(getReportByIdErrorCasesWithoutDetails)(
      'should handle "$description" service error',
      async ({ error }) => {
        const mapId = 'map-123';
        const reportId = 'report-123';
        const userId = 'user-123';

        const getReportByIdRequest = createMockRequest<{
          Params: { mapId: string; reportId: string };
        }>({
          params: { mapId, reportId },
          cookies: { access_token: VALID_TOKEN_MOCK },
        });

        vi.mocked(authProvider.getUserInfo).mockResolvedValue({
          userInfo: { sub: userId },
        } as any);
        vi.mocked(getReportDataById).mockRejectedValue(error);

        await getReportById(getReportByIdRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error fetching report',
        });
      }
    );

    const getReportByIdErrorCasesWithDetails = [
      { error: new Error('not found'), description: 'not found' },
    ];

    it.each(getReportByIdErrorCasesWithDetails)(
      'should handle "$description" service error',
      async ({ error }) => {
        const mapId = 'map-123';
        const reportId = 'report-123';
        const userId = 'user-123';

        const getReportByIdRequest = createMockRequest<{
          Params: { mapId: string; reportId: string };
        }>({
          params: { mapId, reportId },
          cookies: { access_token: VALID_TOKEN_MOCK },
        });

        vi.mocked(authProvider.getUserInfo).mockResolvedValue({
          userInfo: { sub: userId },
        } as any);
        vi.mocked(getReportDataById).mockRejectedValue(error);

        await getReportById(getReportByIdRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error fetching report',
          details: error.message,
        });
      }
    );

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('Some generic error');
      vi.mocked(getReportDataById).mockRejectedValue(error);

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
      const userId = 'user-123';

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(getReportDataById).mockRejectedValue({ unexpected: true });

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
      const userId = 'user-123';
      const filters = [{ field: 'name', op: 'equals', value: 'Test Report' }];

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          scope: MapScope.PUBLIC,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { filters: JSON.stringify(filters) },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith(filters, userId, [
        Roles.ADMIN,
      ]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should handle invalid filters format', async () => {
      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { filters: 'invalid-json' },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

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
      const userId = 'user-123';
      const filters = [{ field: 'name', op: 'equals', value: 'Test Report' }];

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { filters: JSON.stringify(filters) },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(listReportsService).mockRejectedValue(
        new Error('Service error')
      );

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
      });
    });

    it('should work without filters', async () => {
      const userId = 'user-123';

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: {},
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReports = [
        {
          id: 'report-1',
          name: 'Test Report',
          description: 'Description 1',
          scope: MapScope.PUBLIC,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith([], userId, [
        Roles.ADMIN,
      ]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe('updateReport', () => {
    it('should update a report successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(updateReportService).mockResolvedValue(
        mockCreatedReport as any
      );

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(updateReportService).toHaveBeenCalledWith(
        mapId,
        reportId,
        mockReportData,
        userId
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return error when mapId is missing', async () => {
      const reportId = 'report-123';

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: '', reportId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Map ID is required',
      });
    });

    it('should return error when reportId is missing', async () => {
      const mapId = 'map-123';

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId: '' },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Report ID is required',
      });
    });

    it('should return error when request body is missing', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: undefined,
        cookies: { access_token: VALID_TOKEN },
      });

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Request body is required',
      });
    });

    it('should return error when request body is empty object', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: {} as ReportBody,
        cookies: { access_token: VALID_TOKEN },
      });

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Request body is required',
      });
    });

    it('should handle authentication failure', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: mockReportData,
        cookies: { access_token: INVALID_TOKEN },
      });

      const error = new Error('Failed to fetch user info');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Authentication failed - please login again',
      });
    });

    const updateReportErrorCasesWithDetails = [
      {
        error: new Error('Map ID is required'),
        description: 'Map ID is required',
      },
      {
        error: new Error('Report ID is required'),
        description: 'Report ID is required',
      },
      { error: new Error('Body is required'), description: 'Body is required' },
      {
        error: new Error('Owner ID is required'),
        description: 'Owner ID is required',
      },
      {
        error: new Error('Missing required fields'),
        description: 'Missing required fields',
      },
      { error: new Error('not found'), description: 'not found' },
      { error: new Error('already exists'), description: 'already exists' },
      {
        error: new Error('Invalid layer keys'),
        description: 'Invalid layer keys',
      },
      { error: new Error('Invalid plot IDs'), description: 'Invalid plot IDs' },
    ];

    it.each(updateReportErrorCasesWithDetails)(
      'should handle "$description" service error',
      async ({ error }) => {
        const mapId = 'map-123';
        const reportId = 'report-123';
        const userId = 'user-123';

        const updateReportRequest = createMockRequest<{
          Params: { mapId: string; reportId: string };
          Body: ReportBody;
        }>({
          params: { mapId, reportId },
          body: mockReportData,
          cookies: { access_token: VALID_TOKEN },
        });

        vi.mocked(authProvider.getUserInfo).mockResolvedValue({
          userInfo: { sub: userId },
        } as any);
        vi.mocked(updateReportService).mockRejectedValue(error);

        await updateReport(updateReportRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error updating report',
          details: error.message,
        });
      }
    );

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('Some generic error');
      vi.mocked(updateReportService).mockRejectedValue(error);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
      });
    });
  });

  describe('deleteReport', () => {
    it('should delete a report successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(deleteReportService).mockResolvedValue(true);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(deleteReportService).toHaveBeenCalledWith(mapId, reportId, userId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
      );
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe('getReportFile', () => {
    it('should generate and send a report file successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const mockPdfBuffer = Buffer.from('mock pdf content');

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.PUBLIC,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PUBLIC', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);
      vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(getReportDataById).toHaveBeenCalledWith(mapId, reportId);
      expect(validateMapAccess).toHaveBeenCalledWith(mockMap, userId);
      expect(validateReportAccess).toHaveBeenCalledWith(mockReport, userId, [
        Roles.ADMIN,
      ]);
      expect(generateReportFileService).toHaveBeenCalledWith(
        mapId,
        reportId,
        userId
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Type',
        'application/pdf'
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="report.pdf"'
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(mockPdfBuffer);
    });

    it('should return 403 when user cannot access private map for report file', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.PRIVATE,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PRIVATE', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(false);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(validateMapAccess).toHaveBeenCalledWith(mockMap, userId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Forbidden access to private map report',
      });
    });

    it('should return 403 when user cannot access restricted report file', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.RESTRICTED,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PUBLIC', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(false);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(validateReportAccess).toHaveBeenCalledWith(mockReport, userId, [
        Roles.USER,
      ]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Forbidden access to report',
      });
    });

    it('should return error when mapId is missing', async () => {
      const reportId = 'report-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: undefined, reportId } as any,
        cookies: { access_token: VALID_TOKEN },
      });

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Map ID is required',
      });
    });

    it('should return error when reportId is missing', async () => {
      const mapId = 'map-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId: undefined } as any,
        cookies: { access_token: VALID_TOKEN },
      });

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Report ID is required',
      });
    });

    it('should handle authentication failure', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: INVALID_TOKEN },
      });

      const error = new Error('Failed to fetch user info');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'An unexpected error occurred',
      });
    });

    it('should handle "Map ID is required" service error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('Map ID is required');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Map ID is required',
      });
    });

    it('should handle "Report ID is required" service error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('Report ID is required');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Report ID is required',
      });
    });

    it('should handle "not found" service error', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('not found');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'not found',
      });
    });

    it('should handle generic service errors', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('Something went wrong');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'An unexpected error occurred',
      });
    });

    it('should handle non-Error exceptions (unknown type)', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(getReportDataById).mockRejectedValue('unknown error');

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'An unexpected error occurred',
      });
    });
  });

  describe('deleteReport', () => {
    it('should delete a report successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(deleteReportService).mockResolvedValue(true);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(deleteReportService).toHaveBeenCalledWith(mapId, reportId, userId);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return error when mapId is missing', async () => {
      const reportId = 'report-123';

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: '', reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
        details: 'Map ID is required',
      });
    });

    it('should return error when reportId is missing', async () => {
      const mapId = 'map-123';

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId: '' },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
        details: 'Report ID is required',
      });
    });

    it('should return error when report not found', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(deleteReportService).mockResolvedValue(false);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
        details: 'Report not found',
      });
    });

    it('should handle authentication failure', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: INVALID_ACCESS_TOKEN },
      });

      const error = new Error('Failed to fetch user info');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
        details: 'Authentication failed - please login again',
      });
    });

    const deleteReportErrorCasesWithDetails = [
      {
        error: new Error('Map ID is required'),
        description: 'Map ID is required',
      },
      {
        error: new Error('Report ID is required'),
        description: 'Report ID is required',
      },
      {
        error: new Error('Owner ID is required'),
        description: 'Owner ID is required',
      },
      { error: new Error('not found'), description: 'not found' },
    ];

    it.each(deleteReportErrorCasesWithDetails)(
      'should handle "$description" service error',
      async ({ error }) => {
        const mapId = 'map-123';
        const reportId = 'report-123';
        const userId = 'user-123';

        const deleteReportRequest = createMockRequest<{
          Params: { mapId: string; reportId: string };
        }>({
          params: { mapId, reportId },
          cookies: { access_token: VALID_TOKEN_MOCK },
        });

        vi.mocked(authProvider.getUserInfo).mockResolvedValue({
          userInfo: { sub: userId },
        } as any);
        vi.mocked(deleteReportService).mockRejectedValue(error);

        await deleteReport(deleteReportRequest, mockReply as FastifyReply);

        expect(mockReply.status).toHaveBeenCalledWith(
          HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
        );
        expect(mockReply.send).toHaveBeenCalledWith({
          error: 'Error deleting report',
          details: error.message,
        });
      }
    );

    it('should handle service errors with generic error messages', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      const error = new Error('Some generic error');
      vi.mocked(deleteReportService).mockRejectedValue(error);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
      });
    });
  });
});

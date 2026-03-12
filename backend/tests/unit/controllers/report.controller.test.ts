// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest, RouteGenericInterface } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createReport,
  deleteReport,
  getReportById,
  getReportByName,
  getReportFile,
  getReports,
  listReports,
  updateReport,
} from '../../../src/controllers/report.controller.js';
import { Report } from '../../../src/models/report.model.js';
import { authProvider } from '../../../src/providers/provider-resolver.js';
import {
  createReportService,
  deleteReportService,
  generateReportWithInstanceService,
  getReportByNameService,
  getReportDataById,
  getReportWithMapAndPlotsByIdService,
  getReportsService,
  listReportsService,
  updateReportService,
  validateMapAccess,
  validateReportAccess,
} from '../../../src/services/report.service.js';
import { FilterRoute } from '../../../src/types/filter.type.js';
import { MapScope } from '../../../src/types/map.types.js';
import { ReportBody } from '../../../src/types/report.types.js';
import { Roles } from '../../../src/types/roles.enum.js';
import { toReportResponse } from '../../../src/utils/report.mapper.js';
import { INVALID_ACCESS_TOKEN, VALID_TOKEN_MOCK } from '../../constants.js';

const FAKE_NOW = 1762870601001;

vi.mock('../../../src/utils/report.utils.js', () => ({
  getFileReportName: vi.fn(() => `report_${FAKE_NOW}.pdf`),
}));
vi.mock('../../../src/utils/errorUtils.js', () => ({
  serializeErrorForLogging: vi.fn(),
}));
vi.mock('../../../src/services/report.service.js');
vi.mock('../../../src/services/report-file.service.js');
vi.mock('../../../src/providers/provider-resolver.js');
vi.mock('../../../src/utils/report.mapper.js');
vi.mock('../../../src/models/report.model.js', () => ({
  Report: {
    sequelize: {
      transaction: vi.fn(),
    },
    getAttributes: vi.fn(() => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      description: { type: { constructor: { name: 'TEXT' } } },
      createdAt: { type: { constructor: { name: 'DATE' } } },
      updatedAt: { type: { constructor: { name: 'DATE' } } },
    })),
  },
}));

const VALID_TOKEN = VALID_TOKEN_MOCK;
const INVALID_TOKEN = INVALID_ACCESS_TOKEN;

describe('Report Controller', () => {
  let mockReply: Partial<FastifyReply>;
  let mockTransaction: any;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      header: vi.fn().mockReturnThis(),
    };

    vi.mocked(Report.sequelize!.transaction).mockResolvedValue(mockTransaction);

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
      raw: {
        context: {},
      },
      log: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
      },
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
    created_at: new Date(),
    updated_at: new Date(),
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

    it('should create a report successfully without plots (optional field)', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const reportDataWithoutPlots = {
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
        layers: ['layer-1'],
        plots: [],
        frecuency: 'weekly',
      };

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: reportDataWithoutPlots,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(createReportService).mockResolvedValue({
        id: 'report-123',
        ...reportDataWithoutPlots,
        map_id: mapId,
        owner_id: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(createReportService).toHaveBeenCalledWith(
        mapId,
        reportDataWithoutPlots,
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

    it('should return error when layers is empty array', async () => {
      const mapId = 'map-123';
      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: { ...mockReportData, layers: [] },
        cookies: { access_token: VALID_TOKEN },
      });

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'At least one layer is required',
      });
    });

    it('should return error when layers is undefined', async () => {
      const mapId = 'map-123';
      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: { ...mockReportData, layers: undefined as any },
        cookies: { access_token: VALID_TOKEN },
      });

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'At least one layer is required',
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
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
      });
    });

    it('should handle service errors with details', async () => {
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
      const error = new Error('Some service error');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
      });
    });

    it('should handle non-Error exceptions and return 500', async () => {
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
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
      });
    });

    it('should return error when user does not have access to a private map', async () => {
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
      const error = new Error('Insufficient permissions to access this map');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(createReportService).toHaveBeenCalledWith(
        mapId,
        mockReportData,
        userId
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'Insufficient permissions to access this map',
      });
    });
  });

  describe('getReports', () => {
    it('should get reports successfully', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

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

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(getReportsService).mockResolvedValue(reports as any);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportsService).toHaveBeenCalledWith(mapId, userId, roles);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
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

    it('should return 401 if userId is missing from authProvider', async () => {
      const mapId = 'map-123';

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: undefined },
      } as any);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportsService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'UserId is required',
      });
    });

    it('should handle service errors with details', async () => {
      const mapId = 'map-123';
      const userId = 'user-123';
      const roles = [Roles.USER];

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      const error = new Error('Service error');
      vi.mocked(getReportsService).mockRejectedValue(error);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
        scope: MapScope.PUBLIC,
        layers: [],
        plots: [],
        frecuency: 'weekly',
        created_at: new Date(),
        updated_at: new Date(),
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
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error retrieving report by name',
      });
    });

    it('should handle non-Error exceptions with error 500', async () => {
      const mapId = 'map-123';
      const name = 'Test Report';

      const getReportByNameRequest = createMockRequest<{
        Params: { mapId: string; name: string };
      }>({
        params: { mapId, name },
      });

      vi.mocked(getReportByNameService).mockRejectedValue({
        customError: true,
      });

      await getReportByName(getReportByNameRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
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
      const roles = [Roles.ADMIN];

      const expectedReport = {
        id: reportId,
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
        owner: userId,
        layers: [],
        plots: [],
        frecuency: 'weekly',
        map: {
          scope: MapScope.PUBLIC,
          name: 'Test Map',
          layers: [],
          plots: [],
        },
      };

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportWithMapAndPlotsByIdService).mockResolvedValue(
        expectedReport as any
      );
      vi.mocked(validateReportAccess).mockReturnValue(true);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportWithMapAndPlotsByIdService).toHaveBeenCalledWith(
        mapId,
        reportId
      );
      expect(validateReportAccess).toHaveBeenCalledWith(
        expectedReport,
        userId,
        roles
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 when user cannot access report', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.USER];

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReportResponse = {
        id: reportId,
        scope: MapScope.RESTRICTED,
        owner: 'other-user',
        map: {
          scope: MapScope.PUBLIC,
          name: 'Test Map',
          layers: [],
          plots: [],
        },
      };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportWithMapAndPlotsByIdService).mockResolvedValue(
        mockReportResponse as any
      );
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(false);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(validateReportAccess).toHaveBeenCalledWith(
        mockReportResponse,
        userId,
        roles
      );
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

    it('should handle service errors in validation', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.USER];

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      const error = new Error('Service error');
      vi.mocked(getReportWithMapAndPlotsByIdService).mockRejectedValue(error);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report by Id',
      });
    });

    it('should handle authentication failure in helper function', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: INVALID_TOKEN },
      });

      const error = new Error('Failed to fetch user info');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report by Id',
      });
    });

    it('should handle service errors in helper function', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.USER];

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      const error = new Error('Database connection error');
      vi.mocked(getReportWithMapAndPlotsByIdService).mockRejectedValue(error);

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report by Id',
      });
    });

    it('should handle errors after successful validation in getReportById', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          name: 'Test Report',
          description: 'Test Description',
          scope: MapScope.PUBLIC,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      };
      const mockMap = { scope_type: 'PUBLIC', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);

      const toReportResponseError = new Error('Mapping error');
      vi.mocked(toReportResponse).mockImplementation(() => {
        throw toReportResponseError;
      });

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report by Id',
      });
    });
  });

  describe('listReports', () => {
    it('should list reports with filters successfully', async () => {
      const userId = 'user-123';
      const roles = [Roles.ADMIN];
      const filters = [{ field: 'name', op: 'lk', value: 'Test Report' }];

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
        roles,
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith(
        filters,
        userId,
        roles,
        undefined,
        undefined,
        false
      );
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

    it('should handle service errors with details', async () => {
      const userId = 'user-123';
      const roles = [Roles.USER];
      const filters = [{ field: 'name', op: 'lk', value: 'Test Report' }];

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { filters: JSON.stringify(filters) },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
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
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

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
        roles,
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith(
        [],
        userId,
        roles,
        undefined,
        undefined,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return paginated reports when page and pageSize are provided', async () => {
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { page: '1', pageSize: '10' },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockResult = {
        reports: [
          {
            id: 'report-1',
            name: 'Test Report',
            description: 'Description 1',
            scope: MapScope.PUBLIC,
            layers: [],
            plots: [],
            frecuency: 'weekly',
          },
        ],
        total: 1,
        page: 1,
        pageSize: 10,
      };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockResult as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(listReportsService).toHaveBeenCalledWith(
        [],
        userId,
        roles,
        1,
        10,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          data: mockResult.reports,
          pagination: {
            total: 1,
            page: 1,
            pageSize: 10,
            totalPages: 1,
          },
        })
      );
    });

    it('should return 401 if userId is missing from authProvider', async () => {
      const roles = [Roles.ADMIN];

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: {},
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: undefined },
        roles,
      } as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching reports',
        details: 'UserId is required',
      });
    });

    it('should list reports with select=true and return 200', async () => {
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { select: 'true' },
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
        roles,
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith(
        [],
        userId,
        roles,
        undefined,
        undefined,
        true
      );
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
      const roles = [Roles.ADMIN];

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: mockReportData,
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
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);
      vi.mocked(updateReportService).mockResolvedValue(
        mockCreatedReport as any
      );
      vi.mocked(toReportResponse).mockReturnValue(mockCreatedReport as any);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(getReportDataById).toHaveBeenCalledWith(mapId, reportId);
      expect(validateReportAccess).toHaveBeenCalledWith(
        mockReport,
        userId,
        roles
      );
      expect(updateReportService).toHaveBeenCalledWith(
        mapId,
        reportId,
        mockReportData,
        userId,
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should update a public report on a private map', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.TECHNICIAN];

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.PUBLIC,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PRIVATE', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateReportAccess).mockReturnValue(true);
      vi.mocked(updateReportService).mockResolvedValue(
        mockCreatedReport as any
      );
      vi.mocked(toReportResponse).mockReturnValue(mockCreatedReport as any);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(validateReportAccess).toHaveBeenCalledWith(
        mockReport,
        userId,
        roles
      );
      expect(updateReportService).toHaveBeenCalledWith(
        mapId,
        reportId,
        mockReportData,
        userId,
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 when user cannot access report for update', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.USER];

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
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
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(false);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(validateReportAccess).toHaveBeenCalledWith(
        mockReport,
        userId,
        roles
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Forbidden access to report',
      });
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

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-123' },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: { dataValues: { id: reportId } },
        map: { scope_type: 'PUBLIC' },
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Request body is required',
      });
    });

    it('should return error when layers is empty array', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: { ...mockReportData, layers: [] },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: { dataValues: { id: reportId } },
        map: { scope_type: 'PUBLIC' },
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'At least one layer is required',
      });
    });

    it('should return error when layers is undefined', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: { ...mockReportData, layers: undefined as any },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: { dataValues: { id: reportId } },
        map: { scope_type: 'PUBLIC' },
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'At least one layer is required',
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

      expect(mockReply.status).not.toHaveBeenCalled();
      expect(mockReply.send).not.toHaveBeenCalled();
    });

    it('should handle service errors with details', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId, reportId },
        body: mockReportData,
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
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);

      const error = new Error('Update service error');
      vi.mocked(updateReportService).mockRejectedValue(error);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
      });
    });

    it('should handle service errors in helper function for update', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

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
        roles,
      } as any);
      const error = new Error('Database error in helper');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).not.toHaveBeenCalled();
      expect(mockReply.send).not.toHaveBeenCalled();
    });
  });

  describe('getReportFile', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });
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

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
      } as any);
      vi.mocked(generateReportWithInstanceService).mockResolvedValue(
        mockPdfBuffer
      );

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(generateReportWithInstanceService).toHaveBeenCalledWith(
        mapId,
        reportId,
        expect.anything()
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Type',
        'application/pdf'
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Disposition',
        `attachment; filename="report_${FAKE_NOW}.pdf"`
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalledWith(mockPdfBuffer);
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
        details: 'Map ID and Report ID are required',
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
        details: 'Map ID and Report ID are required',
      });
    });

    it('should handle "is required" service error', async () => {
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
      const error = new Error('UserId is required');
      vi.mocked(generateReportWithInstanceService).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Required parameters are missing',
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
      vi.mocked(generateReportWithInstanceService).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'Report or map not found',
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
      vi.mocked(generateReportWithInstanceService).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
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
      vi.mocked(generateReportWithInstanceService).mockRejectedValue(
        'unknown error'
      );

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
      });
    });
  });
  describe('deleteReport', () => {
    let mockTransaction: any;

    beforeEach(() => {
      mockTransaction = {
        commit: vi.fn(),
        rollback: vi.fn(),
      };
      vi.mocked(Report.sequelize!.transaction).mockResolvedValue(
        mockTransaction
      );
    });

    it('should delete a report successfully', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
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
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);
      vi.mocked(deleteReportService).mockResolvedValue(true);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportDataById).toHaveBeenCalledWith(mapId, reportId);
      expect(validateReportAccess).toHaveBeenCalledWith(
        mockReport,
        userId,
        roles
      );
      expect(deleteReportService).toHaveBeenCalledWith(
        mapId,
        reportId,
        userId,
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should delete a public report on a private map', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.TECHNICIAN];

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: reportId,
          scope: MapScope.PUBLIC,
          owner_id: 'other-user',
        },
      };
      const mockMap = { scope_type: 'PRIVATE', owner_id: 'other-user' };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateReportAccess).mockReturnValue(true);
      vi.mocked(deleteReportService).mockResolvedValue(true);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(validateReportAccess).toHaveBeenCalledWith(
        mockReport,
        userId,
        roles
      );
      expect(deleteReportService).toHaveBeenCalledWith(
        mapId,
        reportId,
        userId,
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 when user cannot access report for deletion', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.USER];

      const deleteReportRequest = createMockRequest<{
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
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(false);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(validateReportAccess).toHaveBeenCalledWith(
        mockReport,
        userId,
        roles
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
        details: 'Forbidden access to report',
      });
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
      const roles = [Roles.ADMIN];

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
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
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);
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

      expect(mockReply.status).not.toHaveBeenCalled();
      expect(mockReply.send).not.toHaveBeenCalled();
    });

    it('should handle service errors with details', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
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
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        report: mockReport,
        map: mockMap,
      });
      vi.mocked(validateMapAccess).mockReturnValue(true);
      vi.mocked(validateReportAccess).mockReturnValue(true);

      const error = new Error('Delete service error');
      vi.mocked(deleteReportService).mockRejectedValue(error);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
      });
    });

    it('should handle service errors in helper function for delete', async () => {
      const mapId = 'map-123';
      const reportId = 'report-123';
      const userId = 'user-123';
      const roles = [Roles.ADMIN];

      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      const error = new Error('Database error in helper');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).not.toHaveBeenCalled();
      expect(mockReply.send).not.toHaveBeenCalled();
    });
  });
});

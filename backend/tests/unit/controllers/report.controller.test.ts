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
import { getMapByIdService } from '../../../src/services/map.service.js';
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
vi.mock('../../../src/services/map.service.js');
vi.mock('../../../src/services/report.service.js', async () => {
  return {
    createReportService: vi.fn(),
    deleteReportService: vi.fn(),
    generateReportWithInstanceService: vi.fn(),
    getReportByNameService: vi.fn(),
    getReportDataById: vi.fn(),
    getReportWithMapAndPlotsByIdService: vi.fn(),
    getReportsService: vi.fn(),
    listReportsService: vi.fn(),
    updateReportService: vi.fn(),
  };
});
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

const VALID_MAP_ID = '123e4567-e89b-12d3-a456-426614174000';
const VALID_REPORT_ID = '223e4567-e89b-12d3-a456-426614174001';
const VALID_USER_ID = '323e4567-e89b-12d3-a456-426614174002';
const ANOTHER_USER_ID = '423e4567-e89b-12d3-a456-426614174003';
const VALID_LAYER_ID = '523e4567-e89b-12d3-a456-426614174004';
const VALID_PLOT_ID = '623e4567-e89b-12d3-a456-426614174005';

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

    vi.mocked((Report.sequelize as any).transaction).mockResolvedValue(mockTransaction);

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
    layers: [VALID_LAYER_ID],
    plots: [VALID_PLOT_ID],
    frecuency: 'weekly',
  };

  const mockCreatedReport = {
    id: VALID_REPORT_ID,
    ...mockReportData,
    map_id: VALID_MAP_ID,
    owner: VALID_USER_ID,
    created_at: new Date(),
    updated_at: new Date(),
  };

  describe('createReport', () => {
    it('should create a report successfully', async () => {
      const mapId = '123e4567-e89b-12d3-a456-426614174000';
      const userId = '323e4567-e89b-12d3-a456-426614174002';

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId, roles: [Roles.ADMIN] },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getMapByIdService).mockResolvedValue({
        id: mapId,
        owner: userId,
        scope: MapScope.PUBLIC,
      } as any);
      vi.mocked(createReportService).mockResolvedValue(
        mockCreatedReport as any
      );

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(getMapByIdService).toHaveBeenCalledWith(mapId);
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
      const mapId = VALID_MAP_ID;
      const userId = VALID_USER_ID;
      const reportDataWithoutPlots = {
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
        layers: [VALID_LAYER_ID],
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
        userInfo: { sub: userId, roles: [Roles.ADMIN] },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getMapByIdService).mockResolvedValue({
        id: mapId,
        owner: userId,
        scope: MapScope.PUBLIC,
      } as any);
      vi.mocked(createReportService).mockResolvedValue({
        id: VALID_REPORT_ID,
        ...reportDataWithoutPlots,
        map_id: mapId,
        owner: userId,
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

    it('should return error when layers is empty array', async () => {
      const mapId = VALID_MAP_ID;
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
      const mapId = VALID_MAP_ID;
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
      const mapId = VALID_MAP_ID;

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
      
      vi.mocked(getMapByIdService).mockResolvedValue({
        id: mapId,
        owner: VALID_USER_ID,
        scope: MapScope.PRIVATE,
      } as any);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'You do not have permission to access this report',
      });
    });

    it('should handle service errors with details', async () => {
      const mapId = VALID_MAP_ID;
      const userId = VALID_USER_ID;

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
      const mapId = VALID_MAP_ID;
      const userId = VALID_USER_ID;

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
      const mapId = VALID_MAP_ID;
      const userId = VALID_USER_ID;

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
      const error = new Error('Forbidden access to private map');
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
        details: 'You do not have permission to access this report',
      });
    });

    it('should return status 409 when report name already exists', async () => {
      const mapId = VALID_MAP_ID;
      const userId = VALID_USER_ID;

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
      const error = new Error('Report name already exists');
      vi.mocked(createReportService).mockRejectedValue(error);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(createReportService).toHaveBeenCalledWith(
        mapId,
        mockReportData,
        userId
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_CONFLICT
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'A report with this name already exists',
      });
    });

    it('should return 400 when map is not found', async () => {
      const mapId = '923e4567-e89b-12d3-a456-426614174999';

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(getMapByIdService).mockResolvedValue(null as any);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(getMapByIdService).toHaveBeenCalledWith(mapId);
      expect(authProvider.getUserInfo).not.toHaveBeenCalled();
      expect(createReportService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'The requested resource was not found',
      });
    });

    it('should return 403 when user does not have read access to map', async () => {
      const mapId = VALID_MAP_ID;
      const mapOwner = ANOTHER_USER_ID;
      const requestingUser = VALID_USER_ID;

      const createReportRequest = createMockRequest<{
        Params: { mapId: string };
        Body: ReportBody;
      }>({
        params: { mapId },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(getMapByIdService).mockResolvedValue({
        id: mapId,
        owner: mapOwner,
        scope: MapScope.PRIVATE,
      } as any);

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: requestingUser, roles: [] },
        roles: [],
      } as any);

      await createReport(createReportRequest, mockReply as FastifyReply);

      expect(getMapByIdService).toHaveBeenCalledWith(mapId);
      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(createReportService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating report',
        details: 'You do not have permission to access this report',
      });
    });
  });

  describe('getReports', () => {
    it('should get reports successfully', async () => {
      const reports = [
        {
          id: VALID_REPORT_ID,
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
        params: { mapId: VALID_MAP_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(getMapByIdService).mockResolvedValue({
        id: VALID_MAP_ID,
        name: 'Test Map',
        scope: MapScope.PUBLIC,
      } as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportsService).mockResolvedValue(reports as any);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportsService).toHaveBeenCalledWith(VALID_MAP_ID, VALID_USER_ID, [Roles.ADMIN]);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 400 if map is not found', async () => {
      const mapId = 'non-existent-map-id';

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(getMapByIdService).mockResolvedValue(null as any);

      await getReports(getReportsRequest, mockReply as FastifyReply);

      expect(getMapByIdService).toHaveBeenCalledWith(mapId);
      expect(authProvider.getUserInfo).not.toHaveBeenCalled();
      expect(getReportsService).not.toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Map not found',
      });
    });

    it('should return 401 if userId is missing from authProvider', async () => {
      const mapId = VALID_MAP_ID;

      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(getMapByIdService).mockResolvedValue({
        id: mapId,
        name: 'Test Map',
        scope: MapScope.PUBLIC,
      } as any);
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
      const getReportsRequest = createMockRequest<{
        Params: { mapId: string };
      }>({
        params: { mapId: VALID_MAP_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(getMapByIdService).mockResolvedValue({
        id: VALID_MAP_ID,
        name: 'Test Map',
        scope: MapScope.PUBLIC,
      } as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.USER],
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
      const mapId = VALID_MAP_ID;
      const name = 'Test Report';

      const reportModel = {
        id: VALID_REPORT_ID,
        name: 'Test Report',
        description: 'Test Description',
        owner: 'user-123',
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
      const mapId = VALID_MAP_ID;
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
      const mapId = VALID_MAP_ID;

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
      const mapId = VALID_MAP_ID;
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
        details: 'A required field is missing',
      });
    });

    it('should handle generic service errors for getReportByName', async () => {
      const mapId = VALID_MAP_ID;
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
        error: 'Error fetching report by name',
      });
    });

    it('should handle non-Error exceptions with error 500', async () => {
      const mapId = VALID_MAP_ID;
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
        error: 'Error fetching report by name',
      });
    });
  });

  describe('getReportById', () => {
    it('should get report by id successfully', async () => {
      const expectedReport = {
        id: VALID_REPORT_ID,
        name: 'Test Report',
        description: 'Test Description',
        scope: MapScope.PUBLIC,
        owner: VALID_USER_ID,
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
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportWithMapAndPlotsByIdService).mockResolvedValue(
        expectedReport as any
      );

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportWithMapAndPlotsByIdService).toHaveBeenCalledWith(
        VALID_MAP_ID,
        VALID_REPORT_ID
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 when user cannot access report', async () => {
      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReportResponse = {
        id: VALID_REPORT_ID,
        scope: MapScope.RESTRICTED,
        owner: ANOTHER_USER_ID,
        map: {
          scope: MapScope.PUBLIC,
          name: 'Test Map',
          layers: [],
          plots: [],
        },
      };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportWithMapAndPlotsByIdService).mockResolvedValue(
        mockReportResponse as any
      );

      await getReportById(getReportByIdRequest, mockReply as FastifyReply);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching report',
        details: 'Forbidden access to report',
      });
    });

    it('should return error when mapId is missing', async () => {

      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: '', reportId: VALID_REPORT_ID },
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
      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: '' },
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
      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.USER],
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
      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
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
      const getReportByIdRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.USER],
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
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;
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
          owner: userId,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);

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
      const filters = [{ field: 'name', op: 'lk', value: 'Test Report' }];

      const mockReports = [
        {
          id: VALID_REPORT_ID,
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
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith(
        filters,
        VALID_USER_ID,
        [Roles.ADMIN],
        [],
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
      const filters = [{ field: 'name', op: 'lk', value: 'Test Report' }];

      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { filters: JSON.stringify(filters) },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.USER],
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
      const listReportsRequest = createMockRequest<FilterRoute>({
        query: {},
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReports = [
        {
          id: VALID_REPORT_ID,
          name: 'Test Report',
          description: 'Description 1',
          scope: MapScope.PUBLIC,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith(
        [],
        VALID_USER_ID,
        [Roles.ADMIN],
        [],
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
      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { page: '1', pageSize: '10' },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockResult = {
        reports: [
          {
            id: VALID_REPORT_ID,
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
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockResult as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(listReportsService).toHaveBeenCalledWith(
        [],
        VALID_USER_ID,
        [Roles.ADMIN],
        [],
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

    it('should list reports with select=true and return 200', async () => {
      const listReportsRequest = createMockRequest<FilterRoute>({
        query: { select: 'true' },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReports = [
        {
          id: VALID_REPORT_ID,
          name: 'Test Report',
          description: 'Description 1',
          scope: MapScope.PUBLIC,
          layers: [],
          plots: [],
          frecuency: 'weekly',
        },
      ];

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(listReportsService).mockResolvedValue(mockReports as any);

      await listReports(listReportsRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(listReportsService).toHaveBeenCalledWith(
        [],
        VALID_USER_ID,
        [Roles.ADMIN],
        [],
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
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PUBLIC,
          owner: ANOTHER_USER_ID,
        },
        scope: MapScope.PUBLIC,
        owner: ANOTHER_USER_ID,
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      vi.mocked(updateReportService).mockResolvedValue(
        mockCreatedReport as any
      );
      vi.mocked(toReportResponse).mockReturnValue(mockCreatedReport as any);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(getReportDataById).toHaveBeenCalledWith(VALID_MAP_ID, VALID_REPORT_ID);
      expect(updateReportService).toHaveBeenCalledWith(
        VALID_MAP_ID,
        VALID_REPORT_ID,
        mockReportData,
        VALID_USER_ID,
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_OK
      );
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 403 when user cannot access report for update', async () => {
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PRIVATE,
          owner: ANOTHER_USER_ID,
        },
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);

      await updateReport(updateReportRequest, mockReply as FastifyReply);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'Forbidden access to report',
      });
    });

    it('should return error when mapId is missing', async () => {

      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: '', reportId: VALID_REPORT_ID },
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
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: '' },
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

    it('should return error when layers is empty array', async () => {
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: { ...mockReportData, layers: [] },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        id: VALID_REPORT_ID, scope: MapScope.PUBLIC, owner: VALID_USER_ID,
      } as any);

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
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: { ...mockReportData, layers: undefined as any },
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue({
        id: VALID_REPORT_ID, scope: MapScope.PUBLIC, owner: VALID_USER_ID,
      } as any);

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
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: mockReportData,
        cookies: { access_token: INVALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PRIVATE,
          owner: ANOTHER_USER_ID,
        },
      };

      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      const error = new Error('Failed to fetch user info');
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(error);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: "Forbidden access to report",
      });
    });

    it('should handle service errors with details', async () => {
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PUBLIC,
          owner: ANOTHER_USER_ID,
        },
        scope: MapScope.PUBLIC,
        owner: ANOTHER_USER_ID,
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);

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
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      const error = new Error('Database error in helper');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
      });
    });

    it('should return status 409 when report name already exists', async () => {
      const updateReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
        Body: ReportBody;
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        body: mockReportData,
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PUBLIC,
          owner: ANOTHER_USER_ID,
        },
        scope: MapScope.PUBLIC,
        owner: ANOTHER_USER_ID,
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      const error = new Error('Report name already exists');
      vi.mocked(updateReportService).mockRejectedValue(error);

      await updateReport(updateReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN);
      expect(getReportDataById).toHaveBeenCalledWith(VALID_MAP_ID, VALID_REPORT_ID);
      expect(updateReportService).toHaveBeenCalledWith(
        VALID_MAP_ID,
        VALID_REPORT_ID,
        mockReportData,
        VALID_USER_ID,
        expect.any(Object)
      );
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_CONFLICT
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating report',
        details: 'A report with this name already exists',
      });
    });
  });

  describe('getReportFile', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });
    it('should generate and send a report file successfully', async () => {
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;
      const mockPdfBuffer = Buffer.from('mock pdf content');

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        id: reportId,
        name: 'Test Report',
        owner: userId,
        scope: MapScope.PUBLIC,
      };

      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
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
      const reportId = VALID_REPORT_ID;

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
      const mapId = VALID_MAP_ID;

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

    it('should return forbidden when user does not have read access to report', async () => {
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;
      const anotherUserId = ANOTHER_USER_ID;

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        id: reportId,
        name: 'Test Report',
        owner: anotherUserId,
        scope: MapScope.PRIVATE,
        restricted_read: [],
        restricted_write: [],
      };

      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file report',
        details: 'Forbidden access to report',
      });
      expect(generateReportWithInstanceService).not.toHaveBeenCalled();
    });

    it('should handle "is required" service error', async () => {
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        id: reportId,
        name: 'Test Report',
        owner: userId,
        scope: MapScope.PUBLIC,
      };

      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      const error = new Error('UserId is required');
      vi.mocked(generateReportWithInstanceService).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'A required field is missing',
      });
    });

    it('should handle "not found" service error', async () => {
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;

      const getReportFileRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId, reportId },
        cookies: { access_token: VALID_TOKEN },
      });

      const mockReport = {
        id: reportId,
        name: 'Test Report',
        owner: userId,
        scope: MapScope.PUBLIC,
      };

      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      } as any);
      const error = new Error('not found');
      vi.mocked(generateReportWithInstanceService).mockRejectedValue(error);

      await getReportFile(getReportFileRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error generating report file',
        details: 'The requested resource was not found',
      });
    });

    it('should handle generic service errors', async () => {
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;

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
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;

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
      vi.mocked((Report.sequelize as any).transaction).mockResolvedValue(
        mockTransaction
      );
    });

    it('should delete a report successfully', async () => {
      const mapId = VALID_MAP_ID;
      const reportId = VALID_REPORT_ID;
      const userId = VALID_USER_ID;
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
          owner: ANOTHER_USER_ID,
        },
        scope: MapScope.PUBLIC,
        owner: ANOTHER_USER_ID,
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles,
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
      vi.mocked(deleteReportService).mockResolvedValue(true);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(VALID_TOKEN_MOCK);
      expect(getReportDataById).toHaveBeenCalledWith(mapId, reportId);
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
      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PRIVATE,
          owner: ANOTHER_USER_ID,
        },
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.USER],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);
      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
        details: 'Forbidden access to report',
      });
    });

    it('should return error when mapId is missing', async () => {
      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: '', reportId: VALID_REPORT_ID },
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
      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: '' },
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
      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PUBLIC,
          owner: ANOTHER_USER_ID,
        },
        scope: MapScope.PUBLIC,
        owner: ANOTHER_USER_ID,
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);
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

    it('should handle service errors with details', async () => {;
      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      const mockReport = {
        dataValues: {
          id: VALID_REPORT_ID,
          scope: MapScope.PUBLIC,
          owner: ANOTHER_USER_ID,
        },
        scope: MapScope.PUBLIC,
        owner: ANOTHER_USER_ID,
      };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      vi.mocked(getReportDataById).mockResolvedValue(mockReport as any);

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
      const deleteReportRequest = createMockRequest<{
        Params: { mapId: string; reportId: string };
      }>({
        params: { mapId: VALID_MAP_ID, reportId: VALID_REPORT_ID },
        cookies: { access_token: VALID_TOKEN_MOCK },
      });

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: VALID_USER_ID },
        roles: [Roles.ADMIN],
      } as any);
      const error = new Error('Database error in helper');
      vi.mocked(getReportDataById).mockRejectedValue(error);

      await deleteReport(deleteReportRequest, mockReply as FastifyReply);

      expect(mockReply.status).toHaveBeenCalledWith(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting report',
      });
    });
  });
});

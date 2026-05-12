// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listInstances } from '../../../src/controllers/instance.controller';
import { authProvider } from '../../../src/providers/provider-resolver';
import { listInstancesService } from '../../../src/services/instance.service';
import { Roles } from '../../../src/types/roles.enum';

vi.mock('../../../src/services/instance.service', async () => {
  return {
    getInstanceByIdService: vi.fn(),
    listInstancesService: vi.fn(),
  };
});

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/models/instance.model.js', () => ({
  Instance: {
    getAttributes: vi.fn(() => ({
      id: { type: { constructor: { name: 'UUID' } } },
      created_at: { type: { constructor: { name: 'DATE' } } },
      report_id: { type: { constructor: { name: 'UUID' } } },
    })),
  },
}));

const FAKE_BEARER_TOKEN = `Bearer fake-jwt-token-${Date.now()}`;

const mockUserPermissions = [`resource_access.tool1.roles.${Roles.USER}`];
const mockTechnicianPermissions = [`resource_access.tool1.roles.${Roles.TECHNICIAN}`];
const mockAdminPermissions = [`resource_access.tool1.roles.${Roles.ADMIN}`];

describe('instance.controller', () => {
  let mockReply: FastifyReply;
  let mockRequest: FastifyRequest<{
    Params: { instanceId: string };
    Querystring: { filters?: string; page?: string; pageSize?: string };
    Cookies: { access_token?: string };
  }>;

  const mockInstanceId = '123e4567-e89b-12d3-a456-426614674020';
  const mockReportId = '223e4567-e89b-12d3-a456-426614674020';
  const mockCreatedAt = new Date('2025-12-03');

  beforeEach(() => {
    vi.clearAllMocks();

    mockRequest = {
      params: {
        instanceId: mockInstanceId,
      },
      query: {},
      cookies: {},
      raw: {
        context: {},
      } as any,
    } as unknown as FastifyRequest<{
      Params: { instanceId: string };
      Querystring: { filters?: string; page?: string; pageSize?: string };
      Cookies: { access_token?: string };
    }>;

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      code: vi.fn().mockReturnThis(),
      header: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('listInstances', () => {
    it('should list instances successfully', async () => {
      const mockInstances = [
        {
          id: mockInstanceId,
          created_at: mockCreatedAt,
          report_id: mockReportId,
          report: {
            id: mockReportId,
            name: 'Test Report',
            owner_id: 'owner-id',
            scope: 'PUBLIC',
            map_id: 'map-id',
          },
        },
      ];

      mockRequest.query = { filters: undefined };
      // @ts-ignore
      mockRequest.cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
        roles: [],
        permissions: [],
      } as any);
      vi.mocked(listInstancesService).mockResolvedValue(mockInstances as any);

      await listInstances(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(FAKE_BEARER_TOKEN);
      expect(listInstancesService).toHaveBeenCalledWith(
        [],
        'user-id',
        [],
        [],
        undefined,
        undefined
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 400 when invalid filters JSON provided', async () => {
      mockRequest.query = { filters: 'invalid-json' };
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      // @ts-ignore
      await listInstances(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instances',
        details: 'Invalid filters format',
      });
    });

    it('should handle service errors with handleControllerError', async () => {
      mockRequest.query = { filters: undefined };
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {
          sub: 'user-id',
          resource_access: {
            tool1: {
              roles: [Roles.USER]
            }
          }
        },
        roles: [Roles.USER],
        permissions: mockUserPermissions,
      } as any);
      vi.mocked(listInstancesService).mockRejectedValue(
        new Error('Database connection failed')
      );

      await listInstances(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instances',
      });
    });

    it('should parse filters when provided as JSON string', async () => {
      const filters = [
        {
          field: 'id',
          op: 'eq',
          value: 'f2f8b288-d193-47aa-98fc-b43d0b55f683',
        },
      ];
      mockRequest.query = { filters: JSON.stringify(filters) };
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {
          sub: 'user-id',
          resource_access: {
            tool1: {
              roles: [Roles.TECHNICIAN]
            }
          }
        },
        roles: [Roles.TECHNICIAN],
        permissions: mockTechnicianPermissions,
      } as any);
      vi.mocked(listInstancesService).mockResolvedValue([]);

      await listInstances(mockRequest, mockReply);

      expect(listInstancesService).toHaveBeenCalledWith(
        filters,
        'user-id',
        [Roles.TECHNICIAN],
        mockTechnicianPermissions,
        undefined,
        undefined
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
    });

    it('should handle pagination parameters', async () => {
      mockRequest.query = { page: '2', pageSize: '20' };
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {
          sub: 'user-id',
          resource_access: {
            tool1: {
              roles: [Roles.ADMIN]
            }
          }
        },
        roles: [Roles.ADMIN],
        permissions: mockAdminPermissions,
      } as any);
      vi.mocked(listInstancesService).mockResolvedValue({
        instances: [],
        total: 50,
        page: 2,
        pageSize: 20,
      } as any);

      await listInstances(mockRequest, mockReply);

      expect(listInstancesService).toHaveBeenCalledWith([], 'user-id', [Roles.ADMIN], mockAdminPermissions, 2, 20);
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        data: [],
        pagination: {
          total: 50,
          page: 2,
          pageSize: 20,
          totalPages: 3,
        },
      });
    });
  });
});

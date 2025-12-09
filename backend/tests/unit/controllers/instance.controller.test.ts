// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getInstanceFile,
  listInstances,
} from '../../../src/controllers/instance.controller';
import {
  getInstanceByIdService,
  listInstancesService,
} from '../../../src/services/instance.service';
import { authProvider } from '../../../src/providers/provider-resolver';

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

const FAKE_BEARER_TOKEN = `Bearer fake-jwt-token-${Date.now()}`;

describe('instance.controller', () => {
  let mockReply: FastifyReply;
  let mockRequest: FastifyRequest<{
    Params: { instanceId: string };
    Querystring: { filters?: string };
    Cookies: { access_token?: string };
  }>;

  const mockInstanceId = '123e4567-e89b-12d3-a456-426614674020';
  const mockReportId = '223e4567-e89b-12d3-a456-426614674020';
  const mockDocumentId = '323e4567-e89b-12d3-a456-426614674020';
  const mockCreatedAt = new Date('2025-12-03');
  const mockDocumentContent = Buffer.from('test-pdf-content');

  beforeEach(() => {
    vi.clearAllMocks();

    mockRequest = {
      params: {
        instanceId: mockInstanceId,
      },
      query: {},
      cookies: {},
    } as unknown as FastifyRequest<{
      Params: { instanceId: string };
      Querystring: { filters?: string };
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
      } as any);
      vi.mocked(listInstancesService).mockResolvedValue(mockInstances as any);

      await listInstances(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(FAKE_BEARER_TOKEN);
      expect(listInstancesService).toHaveBeenCalledWith([], 'user-id');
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

    it('should return 400 when user info is invalid', async () => {
      mockRequest.query = { filters: undefined };
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: undefined },
      } as any);

      await listInstances(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instances',
        details: 'Invalid user information',
      });
    });

    it('should return 400 when service throws error', async () => {
      mockRequest.query = { filters: undefined };
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
      } as any);
      vi.mocked(listInstancesService).mockRejectedValue(
        new Error('Database error')
      );

      await listInstances(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instances',
      });
    });

    it('should parse filters when provided as JSON string', async () => {
      const filters = [{ field: 'id', op: 'eq', value: '123' }];
      mockRequest.query = { filters: JSON.stringify(filters) };
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
      } as any);
      vi.mocked(listInstancesService).mockResolvedValue([]);

      await listInstances(mockRequest, mockReply);

      expect(listInstancesService).toHaveBeenCalledWith(filters, 'user-id');
      expect(mockReply.status).toHaveBeenCalledWith(200);
    });
  });

  describe('getInstanceFile', () => {
    it('should return file content successfully', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        document: {
          id: mockDocumentId,
          content: mockDocumentContent,
          created_at: mockCreatedAt,
        },
      };

      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
      } as any);
      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest, mockReply);

      expect(authProvider.getUserInfo).toHaveBeenCalledWith(FAKE_BEARER_TOKEN);
      expect(getInstanceByIdService).toHaveBeenCalledWith(
        mockInstanceId,
        'user-id'
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Disposition',
        `attachment; filename="report-${mockInstanceId}.pdf"`
      );
      expect(mockReply.header).toHaveBeenCalledWith(
        'Content-Type',
        'application/octet-stream'
      );
      expect(mockReply.send).toHaveBeenCalledWith(mockDocumentContent);
    });

    it('should return 404 when instance not found', async () => {
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
      } as any);
      vi.mocked(getInstanceByIdService).mockResolvedValue(null);

      await getInstanceFile(mockRequest, mockReply);

      expect(getInstanceByIdService).toHaveBeenCalledWith(
        mockInstanceId,
        'user-id'
      );
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instance file',
        details: 'Instance not found',
      });
    });

    it('should return 404 when document is not found for instance', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
        document: null,
      };

      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
      } as any);
      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest, mockReply);

      expect(getInstanceByIdService).toHaveBeenCalledWith(
        mockInstanceId,
        'user-id'
      );
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instance file',
        details: 'Document not found for this instance',
      });
    });

    it('should return 400 when service throws error', async () => {
      const dbError = new Error('Database error');
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
      } as any);
      vi.mocked(getInstanceByIdService).mockRejectedValue(dbError);

      await getInstanceFile(mockRequest, mockReply);

      expect(getInstanceByIdService).toHaveBeenCalledWith(
        mockInstanceId,
        'user-id'
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instance file',
      });
    });

    it('should handle undefined document gracefully', async () => {
      const mockInstance = {
        id: mockInstanceId,
        created_at: mockCreatedAt,
        report_id: mockReportId,
      };

      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id' },
      } as any);
      vi.mocked(getInstanceByIdService).mockResolvedValue(mockInstance as any);

      await getInstanceFile(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instance file',
        details: 'Document not found for this instance',
      });
    });

    it('should return 403 when user tries to access a private instance they do not own', async () => {
      (mockRequest as any).cookies = { access_token: FAKE_BEARER_TOKEN };

      const forbiddenError = new Error('Access denied to this instance');
      (forbiddenError as any).statusCode = 403;

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'different-user-id' },
      } as any);
      vi.mocked(getInstanceByIdService).mockRejectedValue(forbiddenError);

      await getInstanceFile(mockRequest, mockReply);

      expect(getInstanceByIdService).toHaveBeenCalledWith(
        mockInstanceId,
        'different-user-id'
      );
      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching instance file',
        details: 'Forbidden: You do not have access to this instance',
      });
    });
  });
});

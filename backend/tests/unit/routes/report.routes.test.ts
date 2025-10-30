import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { reportRoutes } from '../../../src/routes/report.routes.js';
import {
  createReport,
  getReports,
  getReportById,
} from '../../../src/controllers/report.controller.js';
import { Roles } from '../../../src/types/roles.enum.js';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

vi.mock('../../../src/controllers/report.controller.js');
vi.mock('../../../src/schemas/report.schema.js', () => ({
  createReportSchema: 'createReportSchema',
  getReportsSchema: 'getReportsSchema',
  getReportByIdSchema: 'getReportByIdSchema',
}));

describe('Report Routes', () => {
  let mockServer: Partial<FastifyInstanceWithAuth>;
  let mockPost: ReturnType<typeof vi.fn>;
  let mockGet: ReturnType<typeof vi.fn>;
  let mockAuthorizeRoles: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockPost = vi.fn();
    mockGet = vi.fn();
    mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

    mockServer = {
      post: mockPost,
      get: mockGet,
      authorizeRoles: mockAuthorizeRoles,
    };

    vi.clearAllMocks();
  });

  it('should register all report routes with correct configurations', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(2);

    expect(mockPost).toHaveBeenCalledWith(
      '/maps/:mapId/reports',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'createReportSchema',
      },
      createReport
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'getReportsSchema',
      },
      getReports
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'getReportByIdSchema',
      },
      getReportById
    );
  });

  it('should use correct roles authorization for all routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(3);
    expect(mockAuthorizeRoles).toHaveBeenNthCalledWith(1, [
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
    expect(mockAuthorizeRoles).toHaveBeenNthCalledWith(2, [
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
    expect(mockAuthorizeRoles).toHaveBeenNthCalledWith(3, [
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
  });

  it('should use correct schemas for all routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const firstCall = mockPost.mock.calls[0];
    const secondCall = mockGet.mock.calls[0];
    const thirdCall = mockGet.mock.calls[1];

    expect(firstCall[1]).toMatchObject({
      schema: 'createReportSchema',
    });
    expect(secondCall[1]).toMatchObject({
      schema: 'getReportsSchema',
    });
    expect(thirdCall[1]).toMatchObject({
      schema: 'getReportByIdSchema',
    });
  });

  it('should register routes with correct paths', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    expect(mockPost).toHaveBeenCalledWith(
      '/maps/:mapId/reports',
      expect.any(Object),
      expect.any(Function)
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports',
      expect.any(Object),
      expect.any(Function)
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId',
      expect.any(Object),
      expect.any(Function)
    );
  });

  it('should use correct handlers for all routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const firstCall = mockPost.mock.calls[0];
    const secondCall = mockGet.mock.calls[0];
    const thirdCall = mockGet.mock.calls[1];

    expect(firstCall[2]).toBe(createReport);
    expect(secondCall[2]).toBe(getReports);
    expect(thirdCall[2]).toBe(getReportById);
  });

  it('should include preHandler with authorization for all routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const firstCall = mockPost.mock.calls[0];
    const secondCall = mockGet.mock.calls[0];
    const thirdCall = mockGet.mock.calls[1];

    expect(firstCall[1].preHandler).toHaveLength(1);
    expect(secondCall[1].preHandler).toHaveLength(1);
    expect(thirdCall[1].preHandler).toHaveLength(1);
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { reportRoutes } from '../../../src/routes/report.routes.js';
import {
  createReport,
  getReports,
  getReportById,
  getReportByName,
  listReports,
  updateReport,
  deleteReport,
  getReportFile,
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
  getReportByNameSchema: 'getReportByNameSchema',
  listReportsSchema: 'listReportsSchema',
  updateReportSchema: 'updateReportSchema',
  deleteReportSchema: 'deleteReportSchema',
  getReportFileSchema: 'getReportFileSchema',
}));

describe('Report Routes', () => {
  let mockServer: Partial<FastifyInstanceWithAuth>;
  let mockPost: ReturnType<typeof vi.fn>;
  let mockGet: ReturnType<typeof vi.fn>;
  let mockPut: ReturnType<typeof vi.fn>;
  let mockDelete: ReturnType<typeof vi.fn>;
  let mockAuthorizeRoles: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockPost = vi.fn();
    mockGet = vi.fn();
    mockPut = vi.fn();
    mockDelete = vi.fn();
    mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

    mockServer = {
      post: mockPost,
      get: mockGet,
      put: mockPut,
      delete: mockDelete,
      authorizeRoles: mockAuthorizeRoles,
    };

    vi.clearAllMocks();
  });

  it('should register all report routes with correct configurations', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(5);
    expect(mockPut).toHaveBeenCalledTimes(1);
    expect(mockDelete).toHaveBeenCalledTimes(1);

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'getReportByIdSchema',
      },
      getReportById
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports/name/:name',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'getReportByNameSchema',
      },
      getReportByName
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/reports',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'listReportsSchema',
      },
      listReports
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'getReportsSchema',
      },
      getReports
    );

    expect(mockPost).toHaveBeenCalledWith(
      '/maps/:mapId/reports',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'createReportSchema',
      },
      createReport
    );

    expect(mockPut).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'updateReportSchema',
      },
      updateReport
    );

    expect(mockDelete).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'deleteReportSchema',
      },
      deleteReport
    );

    expect(mockGet).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId/file',
      {
        preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
        schema: 'getReportFileSchema',
      },
      getReportFile
    );
  });

  it('should use correct roles authorization for ALL routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(8);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
  });

  it('should use correct schemas for all routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const postCall = mockPost.mock.calls[0];
    const getCalls = mockGet.mock.calls;
    const putCall = mockPut.mock.calls[0];
    const deleteCall = mockDelete.mock.calls[0];

    expect(postCall[1]).toMatchObject({
      schema: 'createReportSchema',
    });

    expect(getCalls[0][1]).toMatchObject({
      schema: 'getReportByIdSchema',
    });
    expect(getCalls[1][1]).toMatchObject({
      schema: 'getReportByNameSchema',
    });
    expect(getCalls[2][1]).toMatchObject({
      schema: 'listReportsSchema',
    });
    expect(getCalls[3][1]).toMatchObject({
      schema: 'getReportsSchema',
    });

    expect(putCall[1]).toMatchObject({
      schema: 'updateReportSchema',
    });
    expect(deleteCall[1]).toMatchObject({
      schema: 'deleteReportSchema',
    });

    expect(getCalls[4][1]).toMatchObject({
      schema: 'getReportFileSchema',
    });
  });

  it('should register routes with correct paths and order', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const getCalls = mockGet.mock.calls;

    expect(getCalls[0][0]).toBe('/maps/:mapId/reports/:reportId');
    expect(getCalls[1][0]).toBe('/maps/:mapId/reports/name/:name');
    expect(getCalls[2][0]).toBe('/reports');
    expect(getCalls[3][0]).toBe('/maps/:mapId/reports');
    expect(getCalls[4][0]).toBe('/maps/:mapId/reports/:reportId/file');

    expect(mockPost).toHaveBeenCalledWith(
      '/maps/:mapId/reports',
      expect.any(Object),
      expect.any(Function)
    );

    expect(mockPut).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId',
      expect.any(Object),
      expect.any(Function)
    );

    expect(mockDelete).toHaveBeenCalledWith(
      '/maps/:mapId/reports/:reportId',
      expect.any(Object),
      expect.any(Function)
    );
  });

  it('should use correct handlers for all routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const postCall = mockPost.mock.calls[0];
    const getCalls = mockGet.mock.calls;
    const putCall = mockPut.mock.calls[0];
    const deleteCall = mockDelete.mock.calls[0];

    expect(postCall[2]).toBe(createReport);
    expect(getCalls[0][2]).toBe(getReportById);
    expect(getCalls[1][2]).toBe(getReportByName);
    expect(getCalls[2][2]).toBe(listReports);
    expect(getCalls[3][2]).toBe(getReports);
    expect(putCall[2]).toBe(updateReport);
    expect(deleteCall[2]).toBe(deleteReport);
    expect(getCalls[4][2]).toBe(getReportFile);
  });

  it('should include preHandler with authorization for ALL routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const postCall = mockPost.mock.calls[0];
    const getCalls = mockGet.mock.calls;
    const putCall = mockPut.mock.calls[0];
    const deleteCall = mockDelete.mock.calls[0];

    expect(postCall[1].preHandler).toHaveLength(1);

    expect(getCalls[0][1].preHandler).toHaveLength(1);
    expect(getCalls[1][1].preHandler).toHaveLength(1);
    expect(getCalls[2][1].preHandler).toHaveLength(1);
    expect(getCalls[3][1].preHandler).toHaveLength(1);
    expect(putCall[1].preHandler).toHaveLength(1);
    expect(deleteCall[1].preHandler).toHaveLength(1);
    expect(getCalls[4][1].preHandler).toHaveLength(1);
  });

  it('should have POST, PUT and DELETE routes WITH authorization preHandler', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const postCall = mockPost.mock.calls[0];
    const putCall = mockPut.mock.calls[0];
    const deleteCall = mockDelete.mock.calls[0];

    expect(postCall[1].preHandler).toHaveLength(1);
    expect(postCall[1].preHandler[0]).toBe(
      mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])
    );
    expect(postCall[1].schema).toBe('createReportSchema');

    expect(putCall[1].preHandler).toHaveLength(1);
    expect(putCall[1].preHandler[0]).toBe(
      mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])
    );
    expect(putCall[1].schema).toBe('updateReportSchema');

    expect(deleteCall[1].preHandler).toHaveLength(1);
    expect(deleteCall[1].preHandler[0]).toBe(
      mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])
    );
    expect(deleteCall[1].schema).toBe('deleteReportSchema');
  });

  it('should register routes in correct order', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const calls = [
      ...mockGet.mock.calls,
      mockPost.mock.calls[0],
      mockPut.mock.calls[0],
      mockDelete.mock.calls[0],
    ];

    expect(calls[0][0]).toBe('/maps/:mapId/reports/:reportId');
    expect(calls[1][0]).toBe('/maps/:mapId/reports/name/:name');
    expect(calls[2][0]).toBe('/reports');
    expect(calls[3][0]).toBe('/maps/:mapId/reports');
    expect(calls[4][0]).toBe('/maps/:mapId/reports/:reportId/file');
    expect(calls[5][0]).toBe('/maps/:mapId/reports');
    expect(calls[6][0]).toBe('/maps/:mapId/reports/:reportId');
    expect(calls[7][0]).toBe('/maps/:mapId/reports/:reportId');
  });

  it('should register DELETE route with correct configuration', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const deleteCall = mockDelete.mock.calls[0];

    expect(deleteCall[0]).toBe('/maps/:mapId/reports/:reportId');
    expect(deleteCall[1]).toMatchObject({
      preHandler: [mockAuthorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: 'deleteReportSchema',
    });
    expect(deleteCall[2]).toBe(deleteReport);
  });

  it('should have consistent authorization across all GET routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const getCalls = mockGet.mock.calls;

    const allGetPreHandlers = getCalls.map((call) => call[1].preHandler[0]);
    const expectedAuthorization = mockAuthorizeRoles([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);

    expect(allGetPreHandlers).toEqual(
      new Array(getCalls.length).fill(expectedAuthorization)
    );
  });

  it('should have consistent authorization across all mutation routes', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const postCall = mockPost.mock.calls[0];
    const putCall = mockPut.mock.calls[0];
    const deleteCall = mockDelete.mock.calls[0];

    const expectedAuthorization = mockAuthorizeRoles([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);

    expect(postCall[1].preHandler[0]).toBe(expectedAuthorization);
    expect(putCall[1].preHandler[0]).toBe(expectedAuthorization);
    expect(deleteCall[1].preHandler[0]).toBe(expectedAuthorization);
  });

  it('should NEVER use Roles.USER in any route authorization', async () => {
    await reportRoutes(mockServer as FastifyInstanceWithAuth);

    const allCalls = mockAuthorizeRoles.mock.calls;

    const allRoles = allCalls.map((call) => call[0]);
    const hasUserRole = allRoles.some((roles) => roles.includes(Roles.USER));
    const allCorrectRoles = allRoles.every(
      (roles) =>
        roles.length === 2 &&
        roles.includes(Roles.ADMIN) &&
        roles.includes(Roles.TECHNICIAN)
    );

    expect(hasUserRole).toBe(false);
    expect(allCorrectRoles).toBe(true);
  });
});

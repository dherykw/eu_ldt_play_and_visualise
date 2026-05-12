// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, beforeEach, type Mock } from 'vitest';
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
  let mockServer: FastifyInstanceWithAuth;
  let mockPost: ReturnType<typeof vi.fn>;
  let mockGet: ReturnType<typeof vi.fn>;
  let mockPut: ReturnType<typeof vi.fn>;
  let mockDelete: ReturnType<typeof vi.fn>;
  let mockAuthorizeRoles: Mock;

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
    } as unknown as FastifyInstanceWithAuth;

    vi.clearAllMocks();
  });

  it('should register all report routes with correct configurations', async () => {
    await reportRoutes(mockServer);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(5);
    expect(mockPut).toHaveBeenCalledTimes(1);
    expect(mockDelete).toHaveBeenCalledTimes(1);

    const postCall = mockPost.mock.calls[0];
    expect(postCall[0]).toBe('/maps/:mapId/reports');
    expect(postCall[1]).toHaveProperty('preValidation');
    expect(postCall[1].preValidation).toHaveLength(1);
    expect(postCall[1]).toHaveProperty('schema');
    expect(postCall[1].schema).toBe('createReportSchema');
    expect(postCall[2]).toBe(createReport);

    const getCall0 = mockGet.mock.calls[0];
    expect(getCall0[0]).toBe('/maps/:mapId/reports/:reportId');
    expect(getCall0[1]).not.toHaveProperty('preValidation');
    expect(getCall0[1]).toHaveProperty('schema');
    expect(getCall0[1].schema).toBe('getReportByIdSchema');
    expect(getCall0[2]).toBe(getReportById);

    const getCall1 = mockGet.mock.calls[1];
    expect(getCall1[0]).toBe('/maps/:mapId/reports/name/:name');
    expect(getCall1[1]).toHaveProperty('preValidation');
    expect(getCall1[1].preValidation).toHaveLength(1);
    expect(getCall1[1]).toHaveProperty('schema');
    expect(getCall1[1].schema).toBe('getReportByNameSchema');
    expect(getCall1[2]).toBe(getReportByName);

    const getCall2 = mockGet.mock.calls[2];
    expect(getCall2[0]).toBe('/reports');
    expect(getCall2[1]).toHaveProperty('schema');
    expect(getCall2[1].schema).toBe('listReportsSchema');
    expect(getCall2[2]).toBe(listReports);

    const getCall3 = mockGet.mock.calls[3];
    expect(getCall3[0]).toBe('/maps/:mapId/reports');
    expect(getCall3[1]).toHaveProperty('preValidation');
    expect(getCall3[1].preValidation).toHaveLength(1);
    expect(getCall3[1]).toHaveProperty('schema');
    expect(getCall3[1].schema).toBe('getReportsSchema');
    expect(getCall3[2]).toBe(getReports);

    const getCall4 = mockGet.mock.calls[4];
    expect(getCall4[0]).toBe('/maps/:mapId/reports/:reportId/file');
    expect(getCall4[1]).toHaveProperty('preValidation');
    expect(getCall4[1].preValidation).toHaveLength(1);
    expect(getCall4[1]).toHaveProperty('schema');
    expect(getCall4[1].schema).toBe('getReportFileSchema');
    expect(getCall4[2]).toBe(getReportFile);

    const putCall = mockPut.mock.calls[0];
    expect(putCall[0]).toBe('/maps/:mapId/reports/:reportId');
    expect(putCall[1]).toHaveProperty('preValidation');
    expect(putCall[1].preValidation).toHaveLength(1);
    expect(putCall[1]).toHaveProperty('schema');
    expect(putCall[1].schema).toBe('updateReportSchema');
    expect(putCall[2]).toBe(updateReport);

    const deleteCall = mockDelete.mock.calls[0];
    expect(deleteCall[0]).toBe('/maps/:mapId/reports/:reportId');
    expect(deleteCall[1]).toHaveProperty('preValidation');
    expect(deleteCall[1].preValidation).toHaveLength(1);
    expect(deleteCall[1]).toHaveProperty('schema');
    expect(deleteCall[1].schema).toBe('deleteReportSchema');
    expect(deleteCall[2]).toBe(deleteReport);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(6);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
  });
});

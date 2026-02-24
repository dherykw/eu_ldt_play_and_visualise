// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import Fastify, { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/datasource.controller';
import {
  checkDataSourceDependencies,
  createDataSource,
  deleteDataSource,
  getDataSourceById,
  getDataSourceByName,
  listDataSources,
  updateDataSource,
} from '../../../src/controllers/datasource.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { datasourceRoutes } from '../../../src/routes/datasource.routes';
import { Roles } from '../../../src/types/roles.enum';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

describe('datasourceRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();

    vi.spyOn(controller, 'getDataSourceById').mockImplementation(
      async (req, reply) => {
        reply.send({
          id: req.params.dataSourceId,
          name: 'Mock Data Source',
          type: 'DATABASE',
          configuration: {},
        });
      }
    );

    vi.spyOn(controller, 'checkDataSourceDependencies').mockImplementation(
      async (req, reply) => {
        reply.send({
          hasDependencies: false,
          dependencies: null,
        });
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Admin'],
    });

    await server.register(authPlugin);
    await datasourceRoutes(server);
    await server.ready();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test('GET /dataSources/:dataSourceId calls getDataSourceById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Mock Data Source',
    });
    expect(controller.getDataSourceById).toHaveBeenCalled();
  });

  test('GET /dataSources/:dataSourceId denies access if user does not have Admin role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.getDataSourceById).not.toHaveBeenCalled();
  });

  test('GET /dataSources/:dataSourceId/check-dependencies returns dependencies when they exist', async () => {
    const mockDependencies = {
      DataSource: {
        DataLayers: [
          {
            id: 'layer-1',
            name: 'Layer 1',
          },
          {
            id: 'layer-2',
            name: 'Layer 2',
          },
        ],
      },
    };

    vi.mocked(controller.checkDataSourceDependencies).mockImplementation(
      async (req, reply) => {
        reply.send({
          hasDependencies: true,
          dependencies: mockDependencies,
        });
      }
    );

    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    const responseBody = response.json();
    expect(responseBody.hasDependencies).toBe(true);
    expect(responseBody.dependencies).toEqual(mockDependencies);
    expect(controller.checkDataSourceDependencies).toHaveBeenCalled();
  });

  test('GET /dataSources/:dataSourceId/check-dependencies returns no dependencies when empty', async () => {
    vi.mocked(controller.checkDataSourceDependencies).mockImplementation(
      async (req, reply) => {
        reply.send({
          hasDependencies: false,
          dependencies: null,
        });
      }
    );

    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    const responseBody = response.json();
    expect(responseBody.hasDependencies).toBe(false);
    expect(responseBody.dependencies).toBeNull();
    expect(controller.checkDataSourceDependencies).toHaveBeenCalled();
  });

  test('GET /dataSources/:dataSourceId/check-dependencies denies access if user does not have proper role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.checkDataSourceDependencies).not.toHaveBeenCalled();
  });
});

describe('datasourceRoutes - Route Registration', () => {
  it('should register all data source routes with correct configurations', async () => {
    const mockGet = vi.fn();
    const mockPost = vi.fn();
    const mockDelete = vi.fn();
    const mockPut = vi.fn();
    const mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

    const mockServer = {
      get: mockGet,
      post: mockPost,
      delete: mockDelete,
      put: mockPut,
      authorizeRoles: mockAuthorizeRoles,
    } as unknown as FastifyInstanceWithAuth;

    await datasourceRoutes(mockServer);

    expect(mockGet).toHaveBeenCalledTimes(4);
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(mockPut).toHaveBeenCalledTimes(1);

    const getCall0 = mockGet.mock.calls[0];
    expect(getCall0[0]).toBe('/dataSources');
    expect(getCall0[1]).toHaveProperty('preValidation');
    expect(getCall0[1].preValidation).toHaveLength(1);
    expect(getCall0[1]).toHaveProperty('schema');
    expect(getCall0[2]).toBe(listDataSources);

    const getCall1 = mockGet.mock.calls[1];
    expect(getCall1[0]).toBe('/dataSources/:dataSourceId');
    expect(getCall1[1]).toHaveProperty('preValidation');
    expect(getCall1[1].preValidation).toHaveLength(1);
    expect(getCall1[1]).toHaveProperty('schema');
    expect(getCall1[2]).toBe(getDataSourceById);

    const getCall2 = mockGet.mock.calls[2];
    expect(getCall2[0]).toBe('/dataSources/:dataSourceId/check-dependencies');
    expect(getCall2[1]).toHaveProperty('preValidation');
    expect(getCall2[1].preValidation).toHaveLength(1);
    expect(getCall2[1]).toHaveProperty('schema');
    expect(getCall2[2]).toBe(checkDataSourceDependencies);

    const postCall = mockPost.mock.calls[0];
    expect(postCall[0]).toBe('/dataSources');
    expect(postCall[1]).toHaveProperty('preValidation');
    expect(postCall[1].preValidation).toHaveLength(1);
    expect(postCall[1]).toHaveProperty('schema');
    expect(postCall[2]).toBe(createDataSource);

    const deleteCall = mockDelete.mock.calls[0];
    expect(deleteCall[0]).toBe('/dataSources/:dataSourceId');
    expect(deleteCall[1]).toHaveProperty('preValidation');
    expect(deleteCall[1].preValidation).toHaveLength(1);
    expect(deleteCall[1]).toHaveProperty('schema');
    expect(deleteCall[2]).toBe(deleteDataSource);

    const getCall3 = mockGet.mock.calls[3];
    expect(getCall3[0]).toBe('/dataSources/name/:name');
    expect(getCall3[1]).toHaveProperty('preValidation');
    expect(getCall3[1].preValidation).toHaveLength(1);
    expect(getCall3[1]).toHaveProperty('schema');
    expect(getCall3[2]).toBe(getDataSourceByName);

    const putCall = mockPut.mock.calls[0];
    expect(putCall[0]).toBe('/dataSources/:dataSourceId');
    expect(putCall[1]).toHaveProperty('preValidation');
    expect(putCall[1].preValidation).toHaveLength(1);
    expect(putCall[1]).toHaveProperty('schema');
    expect(putCall[2]).toBe(updateDataSource);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(7);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([Roles.ADMIN]);
  });
});

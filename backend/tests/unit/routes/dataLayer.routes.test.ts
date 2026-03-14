// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import Fastify, { FastifyInstance, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/dataLayer.controller';
import {
  checkDataLayerDependencies,
  createDataLayer,
  deleteDataLayer,
  getDataLayerById,
  getDataLayerByName,
  getDataLayerData,
  listDataLayers,
  updateDataLayer,
} from '../../../src/controllers/dataLayer.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { dataLayerRoutes } from '../../../src/routes/dataLayer.routes';
import * as dataLayerDataService from '../../../src/services/dataLayerData.service';
import * as dataLayerService from '../../../src/services/dataLayer.service';
import { Roles } from '../../../src/types/roles.enum';

vi.mock('../../../src/utils/errorUtils', () => ({
  serializeErrorForLogging: vi.fn(),
}));

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

const FAKE_TOKEN = `Bearer fake-token-${Date.now()}`;

describe('dataLayerRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();

    vi.clearAllMocks();

    vi.spyOn(controller, 'createDataLayer').mockImplementation(
      async (req, reply) => {
        reply.code(201).send({
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: req.body.name,
          dataSource: {
            id: req.body.dataSource,
            name: 'Test Data Source',
          },
          type: req.body.type,
          configuration: req.body.configuration,
        });
      }
    );

    vi.spyOn(controller, 'getDataLayerById').mockImplementation(
      async (req, reply) => {
        reply.send({
          id: req.params.dataLayerId,
          name: 'Mock Data Layer',
          owner: 'owner-id',
          dataSource: {
            id: 'ds-id',
            name: 'Mock Data Source',
          },
          type: 'STATIC',
          configuration: {},
        });
      }
    );

    vi.spyOn(controller, 'listDataLayers').mockImplementation(
      async (req, reply) => {
        reply.send([
          {
            id: '123e4567-e89b-12d3-a456-426614174000',
            name: 'Mock Data Layer 1',
            owner: 'owner-id',
            dataSource: {
              id: 'ds-id',
              name: 'Mock Data Source',
            },
            type: 'STATIC',
            configuration: {},
          },
        ]);
      }
    );

    vi.spyOn(controller, 'updateDataLayer').mockImplementation(
      async (req, reply) => {
        if (Object.keys(req.body).length === 0) {
          return reply.status(400).send({ error: 'Request body is required' });
        }
        return reply.send({
          id: req.params.dataLayerId,
          name: req.body.name || 'Mock Data Layer',
          dataSource: {
            id: req.body.dataSource || 'ds-id',
            name: 'Mock Data Source',
          },
          type: req.body.type || 'STATIC',
          configuration: req.body.configuration
            ? { ...req.body.configuration }
            : {},
        });
      }
    );

    vi.spyOn(controller, 'getDataLayerByName').mockImplementation(
      async (req, reply) => {
        const { name } = req.params;
        if (name === 'test-layer') {
          reply.send([
            {
              id: '123e4567-e89b-12d3-a456-426614174000',
              name: 'test-layer',
              owner: 'owner-id',
              dataSource: {
                id: 'ds-id',
                name: 'Mock Data Source',
              },
              type: 'STATIC',
              configuration: {},
            },
          ]);
        } else {
          reply.send([]);
        }
      }
    );

    vi.spyOn(controller, 'checkDataLayerDependencies').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === 'layer-with-deps') {
          reply.send({
            hasDependencies: true,
            dependencies: {
              DataLayer: {
                Maps: [{ id: 'map-1', name: 'Map 1' }],
                Plots: [{ id: 'plot-1', name: 'Plot 1' }],
              },
            },
          });
        } else {
          reply.send({
            hasDependencies: false,
            dependencies: null,
          });
        }
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Technician'],
    });

    await server.register(authPlugin);

    // Add hook to initialize req.raw.context for all requests
    server.addHook('onRequest', async (request: FastifyRequest) => {
      (request.raw as any).context ??= {};
    });

    await dataLayerRoutes(server);
    await server.ready();
  });

  test('POST /dataLayers calls createDataLayer controller', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/dataLayers',
      headers: {
        authorization: FAKE_TOKEN,
      },
      payload: {
        name: 'Test Data Layer',
        owner: '550e8400-e29b-41d4-a716-446655440000',
        dataSource: '550e8400-e29b-41d4-a716-446655440001',
        type: 'STATIC',
        configuration: {},
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Data Layer',
      dataSource: {
        id: '550e8400-e29b-41d4-a716-446655440001',
        name: 'Test Data Source',
      },
      type: 'STATIC',
      configuration: {},
    });
    expect(controller.createDataLayer).toHaveBeenCalled();
  });

  test('POST /dataLayers denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    (controller.createDataLayer as any).mockImplementationOnce(() => {
      throw new Error(
        'createDataLayer should not be called when access is denied'
      );
    });

    const response = await server.inject({
      method: 'POST',
      url: '/dataLayers',
      headers: {
        authorization: FAKE_TOKEN,
      },
      payload: {
        name: 'Unauthorized Data Layer',
        owner: '550e8400-e29b-41d4-a716-446655440000',
        dataSource: '550e8400-e29b-41d4-a716-446655440001',
        type: 'STATIC',
        configuration: {},
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  test('GET /dataLayers/:dataLayerId calls getDataLayerById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: FAKE_TOKEN,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Mock Data Layer',
      owner: 'owner-id',
      dataSource: {
        id: 'ds-id',
        name: 'Mock Data Source',
      },
      type: 'STATIC',
      configuration: {},
    });
    expect(controller.getDataLayerById).toHaveBeenCalled();
  });

  test('GET /dataLayers/:dataLayerId denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    (controller.getDataLayerById as any).mockImplementationOnce(() => {
      throw new Error(
        'getDataLayerById should not be called when access is denied'
      );
    });

    const response = await server.inject({
      method: 'GET',
      url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: FAKE_TOKEN,
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  test('PUT /dataLayers/:dataLayerId denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    (controller.updateDataLayer as any).mockImplementationOnce(() => {
      throw new Error(
        'updateDataLayer should not be called when access is denied'
      );
    });

    const response = await server.inject({
      method: 'PUT',
      url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: FAKE_TOKEN,
      },
      payload: {
        name: 'Unauthorized Update',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  test('PUT /dataLayers/:dataLayerId returns 400 if dataLayerId is invalid', async () => {
    const response = await server.inject({
      method: 'PUT',
      url: '/dataLayers/invalid-uuid',
      headers: {
        authorization: FAKE_TOKEN,
      },
      payload: {
        name: 'Invalid ID Update',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: 'Bad Request',
    });
    expect(controller.updateDataLayer).not.toHaveBeenCalled();
  });

  test('PUT /dataLayers/:dataLayerId returns 400 if body is empty', async () => {
    const response = await server.inject({
      method: 'PUT',
      url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: FAKE_TOKEN,
      },
      payload: {},
    });

    expect([400, 500]).toContain(response.statusCode);
    expect(response.json()).toHaveProperty('error');
    expect(controller.updateDataLayer).toHaveBeenCalled();
  });

  describe('GET /dataLayers/name/:name', () => {
    test('calls getDataLayerByName controller and returns data layer', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/name/test-layer',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'test-layer',
          owner: 'owner-id',
          dataSource: {
            id: 'ds-id',
            name: 'Mock Data Source',
          },
          type: 'STATIC',
          configuration: {},
        },
      ]);
      expect(controller.getDataLayerByName).toHaveBeenCalled();
    });

    test('returns empty array when no data layer is found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/name/non-existent',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([]);
      expect(controller.getDataLayerByName).toHaveBeenCalled();
    });

    test('returns 400 when name is missing', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/name/',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toHaveProperty('error');
    });
  });

  describe('GET /dataLayers/:dataLayerId/updateLayer', () => {
    beforeEach(() => {
      vi.spyOn(dataLayerService, 'getDataLayerByIdService').mockResolvedValue(
        {} as any
      );

      vi.spyOn(controller, 'getDataLayerData').mockImplementation(
        async (req, reply) => {
          (req.raw as any).context ??= {};
          reply.send({
            bounds: [0, 1, 2, 3],
            data: {
              some: 'data',
            },
            errors: [],
            properties: ['some', 'properties'],
          });
        }
      );
      vi.spyOn(dataLayerDataService, 'fetchDataLayerData').mockResolvedValue({
        data: { some: 'data' },
        properties: ['some', 'properties'],
        errors: [],
        bounds: [0, 1, 2, 3],
      });
    });

    test('calls getDataLayerData controller', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/updateLayer',
        headers: {
          authorization: `Bearer fake-token-${Date.now()}`,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        bounds: [0, 1, 2, 3],
        data: {
          some: 'data',
        },
        errors: [],
        properties: ['some', 'properties'],
      });
    });

    test('denies access if user does not have Technician, Admin or User role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['Viewer'],
      });

      (controller.getDataLayerData as any).mockImplementationOnce(() => {
        throw new Error(
          'getDataLayerData should not be called when access is denied'
        );
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/updateLayer',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
    });
  });

  describe('GET /dataLayers/:dataLayerId/check-dependencies', () => {
    test('calls checkDataLayerDependencies controller with correct path', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        hasDependencies: false,
        dependencies: null,
      });
      expect(controller.checkDataLayerDependencies).toHaveBeenCalled();
    });

    test('returns dependencies when data layer has maps and plots', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/layer-with-deps/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        hasDependencies: true,
        dependencies: {
          DataLayer: {
            Maps: [{ id: 'map-1', name: 'Map 1' }],
            Plots: [{ id: 'plot-1', name: 'Plot 1' }],
          },
        },
      });
    });

    test('denies access if user does not have Technician or Admin role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['Viewer'],
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
    });

    test('allows access for Technician role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['Technician'],
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
    });

    test('allows access for Admin role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['Admin'],
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
    });
  });

  describe('dataLayerRoutes - Route Registration', () => {
    it('should register all data layer routes with correct configurations', async () => {
      const mockPost = vi.fn();
      const mockGet = vi.fn();
      const mockPut = vi.fn();
      const mockDelete = vi.fn();
      const mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

      const mockServer = {
        post: mockPost,
        get: mockGet,
        put: mockPut,
        delete: mockDelete,
        authorizeRoles: mockAuthorizeRoles,
      } as unknown as FastifyInstanceWithAuth;

      await dataLayerRoutes(mockServer);

      expect(mockPost).toHaveBeenCalledTimes(1);
      expect(mockGet).toHaveBeenCalledTimes(5);
      expect(mockPut).toHaveBeenCalledTimes(1);
      expect(mockDelete).toHaveBeenCalledTimes(1);

      const postCall = mockPost.mock.calls[0];
      expect(postCall[0]).toBe('/dataLayers');
      expect(postCall[1]).toHaveProperty('preValidation');
      expect(postCall[1].preValidation).toHaveLength(1);
      expect(postCall[1]).toHaveProperty('schema');
      expect(postCall[2]).toBe(createDataLayer);

      const getCall0 = mockGet.mock.calls[0];
      expect(getCall0[0]).toBe('/dataLayers/:dataLayerId');
      expect(getCall0[1]).toHaveProperty('preValidation');
      expect(getCall0[1].preValidation).toHaveLength(1);
      expect(getCall0[1]).toHaveProperty('schema');
      expect(getCall0[2]).toBe(getDataLayerById);

      const getCall1 = mockGet.mock.calls[1];
      expect(getCall1[0]).toBe('/dataLayers');
      expect(getCall1[1]).toHaveProperty('preValidation');
      expect(getCall1[1].preValidation).toHaveLength(1);
      expect(getCall1[1]).toHaveProperty('schema');
      expect(getCall1[2]).toBe(listDataLayers);

      const putCall = mockPut.mock.calls[0];
      expect(putCall[0]).toBe('/dataLayers/:dataLayerId');
      expect(putCall[1]).toHaveProperty('preValidation');
      expect(putCall[1].preValidation).toHaveLength(1);
      expect(putCall[1]).toHaveProperty('schema');
      expect(putCall[2]).toBe(updateDataLayer);

      const deleteCall = mockDelete.mock.calls[0];
      expect(deleteCall[0]).toBe('/dataLayers/:dataLayerId');
      expect(deleteCall[1]).toHaveProperty('preValidation');
      expect(deleteCall[1].preValidation).toHaveLength(1);
      expect(deleteCall[1]).toHaveProperty('schema');
      expect(deleteCall[2]).toBe(deleteDataLayer);

      const getCall2 = mockGet.mock.calls[2];
      expect(getCall2[0]).toBe('/dataLayers/name/:name');
      expect(getCall2[1]).toHaveProperty('preValidation');
      expect(getCall2[1].preValidation).toHaveLength(1);
      expect(getCall2[1]).toHaveProperty('schema');
      expect(getCall2[2]).toBe(getDataLayerByName);

      const getCall3 = mockGet.mock.calls[3];
      expect(getCall3[0]).toBe('/dataLayers/:dataLayerId/check-dependencies');
      expect(getCall3[1]).toHaveProperty('preValidation');
      expect(getCall3[1].preValidation).toHaveLength(1);
      expect(getCall3[1]).toHaveProperty('schema');
      expect(getCall3[2]).toBe(checkDataLayerDependencies);

      const getCall4 = mockGet.mock.calls[4];
      expect(getCall4[0]).toBe('/dataLayers/:dataLayerId/updateLayer');
      expect(getCall4[1]).toHaveProperty('preValidation');
      expect(getCall4[1].preValidation).toHaveLength(1);
      expect(getCall4[1]).toHaveProperty('schema');
      expect(getCall4[2]).toBe(getDataLayerData);

      expect(mockAuthorizeRoles).toHaveBeenCalledTimes(8);
      expect(mockAuthorizeRoles).toHaveBeenCalledWith([
        Roles.ADMIN,
        Roles.TECHNICIAN,
      ]);
      expect(mockAuthorizeRoles).toHaveBeenCalledWith([
        Roles.ADMIN,
        Roles.TECHNICIAN,
        Roles.USER,
      ]);
    });
  });
});

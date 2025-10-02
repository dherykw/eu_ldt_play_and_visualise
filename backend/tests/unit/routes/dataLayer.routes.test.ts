import Fastify from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/dataLayer.controller';
import * as dataLayerDataService from '../../../src/services/dataLayerData.service';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { dataLayerRoutes } from '../../../src/routes/dataLayer.routes';

describe('dataLayerRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();

    vi.spyOn(controller, 'createDataLayer').mockImplementation(
      async (req, reply) => {
        reply.code(201).send({
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: req.body.name,
          dataSource: req.body.dataSource,
          scope: req.body.scope,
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
          dataSource: 'ds-id',
          scope: { type: 'MUNICIPALITY', municipality: 'mun-id' },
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
            dataSource: 'ds-id',
            scope: { type: 'MUNICIPALITY', municipality: 'mun-id' },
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
          dataSource: req.body.dataSource || 'ds-id',
          scope: req.body.scope || {
            type: 'MUNICIPALITY',
            municipality: 'mun-id',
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
              dataSource: 'ds-id',
              scope: { type: 'MUNICIPALITY', municipality: 'mun-id' },
              type: 'STATIC',
              configuration: {},
            },
          ]);
        } else {
          reply.send([]);
        }
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Technician'],
    });

    await server.register(authPlugin);
    await dataLayerRoutes(server);
    await server.ready();
  });

  test('POST /dataLayers calls createDataLayer controller', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/dataLayers',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Test Data Layer',
        owner: '550e8400-e29b-41d4-a716-446655440000',
        dataSource: '550e8400-e29b-41d4-a716-446655440001',
        scope: {
          type: 'MUNICIPALITY',
          municipality: '550e8400-e29b-41d4-a716-446655440002',
        },
        type: 'STATIC',
        configuration: {},
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Data Layer',
      dataSource: '550e8400-e29b-41d4-a716-446655440001',
      scope: {
        type: 'MUNICIPALITY',
        municipality: '550e8400-e29b-41d4-a716-446655440002',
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

    const response = await server.inject({
      method: 'POST',
      url: '/dataLayers',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Unauthorized Data Layer',
        owner: '550e8400-e29b-41d4-a716-446655440000',
        dataSource: '550e8400-e29b-41d4-a716-446655440001',
        scope: {
          type: 'MUNICIPALITY',
          municipality: '550e8400-e29b-41d4-a716-446655440002',
        },
        type: 'STATIC',
        configuration: {},
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.createDataLayer).not.toHaveBeenCalled();
  });

  test('GET /dataLayers/:dataLayerId calls getDataLayerById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Mock Data Layer',
      owner: 'owner-id',
      dataSource: 'ds-id',
      scope: { type: 'MUNICIPALITY', municipality: 'mun-id' },
      type: 'STATIC',
      configuration: {},
    });
    expect(controller.getDataLayerById).toHaveBeenCalled();
  });

  test('GET /dataLayers/:dataLayerId denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.getDataLayerById).not.toHaveBeenCalled();
  });

  test('GET /dataLayers calls listDataLayers controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/dataLayers',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([
      {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Mock Data Layer 1',
        owner: 'owner-id',
        dataSource: 'ds-id',
        scope: { type: 'MUNICIPALITY', municipality: 'mun-id' },
        type: 'STATIC',
        configuration: {},
      },
    ]);
    expect(controller.listDataLayers).toHaveBeenCalled();
  });

  test('PUT /dataLayers/:dataLayerId denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'PUT',
      url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Unauthorized Update',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.updateDataLayer).not.toHaveBeenCalled();
  });

  test('PUT /dataLayers/:dataLayerId returns 400 if dataLayerId is invalid', async () => {
    const response = await server.inject({
      method: 'PUT',
      url: '/dataLayers/invalid-uuid',
      headers: {
        authorization: 'Bearer fake-token',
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
        authorization: 'Bearer fake-token',
      },
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'Request body is required',
    });
    expect(controller.updateDataLayer).toHaveBeenCalled();
  });

  describe('GET /dataLayers/name/:name', () => {
    test('calls getDataLayerByName controller and returns data layer', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/name/test-layer',
        headers: {
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'test-layer',
          owner: 'owner-id',
          dataSource: 'ds-id',
          scope: { type: 'MUNICIPALITY', municipality: 'mun-id' },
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.getDataLayerByName).not.toHaveBeenCalled();
    });
  });

  describe('GET /dataLayers/:dataLayerId/updateLayer', () => {
    beforeEach(() => {
      vi.spyOn(controller, 'getDataLayerData').mockImplementation(
        async (req, reply) => {
          reply.send({
            id: req.params.dataLayerId,
            data: { some: 'data' },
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

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/updateLayer',
        headers: {
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.getDataLayerData).not.toHaveBeenCalled();
    });
  });
});

import Fastify from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/map.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { mapRoutes } from '../../../src/routes/map.routes';

describe('mapRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();
    process.env.JWT_SECRET = 'test-secret';

    vi.spyOn(controller, 'createMap').mockImplementation(async (req, reply) => {
      reply.code(201).send({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: req.body.name,
        scope: req.body.scope,
        data: req.body.data,
        description: req.body.description,
        layers: req.body.layers,
        plots: req.body.plots,
      });
    });

    vi.spyOn(controller, 'getMapById').mockImplementation(
      async (req, reply) => {
        reply.send({
          id: req.params.mapId,
          name: 'Mock Map',
          data: 'imagen',
          description: 'Prueba',
          scope: 'PUBLIC',
          layers: [],
          plots: [],
        });
      }
    );

    vi.spyOn(controller, 'listMaps').mockImplementation(async (req, reply) => {
      reply.send([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Mock Map',
          data: 'imagen',
          description: 'Prueba',
          scope: 'PUBLIC',
          layers: [],
          plots: [],
        },
      ]);
    });

    vi.spyOn(controller, 'updateMap').mockImplementation(async (req, reply) => {
      if (Object.keys(req.body).length === 0) {
        return reply.status(400).send({ error: 'Request body is required' });
      }
      return reply.send({
        id: req.params.mapId,
        name: req.body.name || 'Mock Map',
        data: req.body.data || 'imagen',
        description: req.body.description || 'Prueba',
        scope: req.body.scope || 'PUBLIC',
        layers: req.body.layers || [],
        plots: req.body.plots || [],
      });
    });

    vi.spyOn(controller, 'getMapByName').mockImplementation(
      async (req, reply) => {
        const { name } = req.params;
        if (name === 'test-map') {
          reply.send([
            {
              id: '123e4567-e89b-12d3-a456-426614174000',
              name: 'test-map',
              data: 'imagen',
              description: 'Prueba',
              scope: 'PUBLIC',
              layers: [],
              plots: [],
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
    await mapRoutes(server);
    await server.ready();
  });

  test('POST /maps calls createMap controller', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/maps',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Test Map',
        data: 'imagen',
        description: 'Prueba',
        scope: 'PUBLIC',
        layers: [],
        plots: [],
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Map',
      data: 'imagen',
      description: 'Prueba',
      scope: 'PUBLIC',
      layers: [],
      plots: [],
    });
    expect(controller.createMap).toHaveBeenCalled();
  });

  test('POST /maps denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'POST',
      url: '/maps',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Unauthorized Map',
        data: 'imagen',
        description: 'Prueba',
        scope: 'PUBLIC',
        layers: [],
        plots: [],
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.createMap).not.toHaveBeenCalled();
  });

  test('GET /maps/:mapId calls getMapById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/maps/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Mock Map',
      data: 'imagen',
      description: 'Prueba',
      scope: 'PUBLIC',
      layers: [],
      plots: [],
    });
    expect(controller.getMapById).toHaveBeenCalled();
  });

  test('GET /maps/:mapId denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/maps/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.getMapById).not.toHaveBeenCalled();
  });

  test('GET /maps calls listMaps controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/maps',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([
      {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Mock Map',
        data: 'imagen',
        description: 'Prueba',
        scope: 'PUBLIC',
        layers: [],
        plots: [],
      },
    ]);
    expect(controller.listMaps).toHaveBeenCalled();
  });

  test('PUT /maps/:mapId denies access if user does not have Technician role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'PUT',
      url: '/maps/123e4567-e89b-12d3-a456-426614174000',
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
    expect(controller.updateMap).not.toHaveBeenCalled();
  });

  test('PUT /maps/:mapId returns 400 if mapId is invalid', async () => {
    const response = await server.inject({
      method: 'PUT',
      url: '/maps/invalid-uuid',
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
    expect(controller.updateMap).not.toHaveBeenCalled();
  });

  test('PUT /maps/:mapId returns 400 if body is empty', async () => {
    const response = await server.inject({
      method: 'PUT',
      url: '/maps/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'Request body is required',
    });
    expect(controller.updateMap).toHaveBeenCalled();
  });

  describe('GET /maps/name/:name', () => {
    test('calls getMapByName controller and returns Map', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/maps/name/test-map',
        headers: {
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'test-map',
          data: 'imagen',
          description: 'Prueba',
          scope: 'PUBLIC',
          layers: [],
          plots: [],
        },
      ]);
      expect(controller.getMapByName).toHaveBeenCalled();
    });

    test('returns empty array when no Map is found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/maps/name/non-existent',
        headers: {
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([]);
      expect(controller.getMapByName).toHaveBeenCalled();
    });

    test('returns 400 when name is missing', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/maps/name/',
        headers: {
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
        message: 'params/name must NOT have fewer than 1 characters',
      });
      expect(controller.getMapByName).not.toHaveBeenCalled();
    });
  });
});

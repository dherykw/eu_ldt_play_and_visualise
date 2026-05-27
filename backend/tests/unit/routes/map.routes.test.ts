// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import Fastify, { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/map.controller';
import {
  checkMapDependencies,
  checkMapLayerDependencies,
  checkMapPlotDependencies,
  createMap,
  deleteMap,
  exportMapData,
  exportMapImage,
  getInstanceFile,
  getMapById,
  getMapByName,
  getPublishCategories,
  listMaps,
  publishMap,
  updateMap,
} from '../../../src/controllers/map.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { mapRoutes } from '../../../src/routes/map.routes';
import { Roles } from '../../../src/types/roles.enum';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

vi.mock('@maplibre/maplibre-gl-native', () => {
  const mockMapInstance = {
    load: vi.fn((style, callback) => callback(null)),
    addSource: vi.fn(),
    addLayer: vi.fn(),
    render: vi.fn((options, callback) =>
      callback(null, Buffer.from('mocked-pixel-data'))
    ),
    release: vi.fn(),
  };
  return {
    default: {
      Map: vi.fn(() => mockMapInstance),
    },
    Map: vi.fn(() => mockMapInstance),
  };
});

const fakeBearerToken = `Bearer fake-jwt-token-${Date.now()}`;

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
      reply.send({
        data: [
          {
            id: '123e4567-e29b-41d4-a716-446655440000',
            name: 'Mock Map',
            data: 'imagen',
            description: 'Prueba',
            scope: 'PUBLIC',
            layers: [],
            plots: [],
          },
        ],
        pagination: {
          total: 1,
          page: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    vi.spyOn(controller, 'updateMap').mockImplementation(async (req, reply) => {
      if (Object.keys(req.body).length === 0) {
        return reply.status(400).send({ error: 'Request body is required' });
      }
      return reply.send({
        id: req.params.mapId,
        name: req.body.name || 'Mock Map',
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

    vi.spyOn(controller, 'exportMapImage').mockImplementation(
      async (req, reply) => {
        if (!req.query.exportData) {
          return reply.code(400).send({
            error: 'Missing export data',
            details: 'exportData query parameter is required.',
          });
        }

        try {
          const parsedData = JSON.parse(req.query.exportData);
          const format = parsedData.format?.toLowerCase();

          if (!format) {
            return reply.code(400).send({ error: 'Format is required' });
          }

          reply.header('Content-Type', `image/${format}`);
          reply.header(
            'Content-Disposition',
            `attachment; filename="map-export.${format}"`
          );

          return reply.code(200).send(Buffer.from(`fake-${format}-data`));
        } catch {
          return reply.code(400).send({
            error: 'Invalid exportData',
            details: 'exportData must be a valid JSON string.',
          });
        }
      }
    );

    vi.spyOn(controller, 'getInstanceFile').mockImplementation(
      async (req, reply) => {
        const { instanceId } = req.params;
        reply
          .header(
            'Content-Disposition',
            `attachment; filename="report-${instanceId}.pdf"`
          )
          .header('Content-Type', 'application/octet-stream')
          .send(Buffer.from('PDF content'));
      }
    );

    vi.spyOn(controller, 'checkMapDependencies').mockImplementation(
      async (req, reply) => {
        const { mapId } = req.params;
        reply.send({
          hasDependencies: true,
          dependencies: {
            Map: {
              id: mapId,
              name: 'Mock Map',
              Reports: [{ id: 'report-1', name: 'Report 1' }],
              Plots: [],
              Municipalities: [],
            },
          },
        });
      }
    );

    vi.spyOn(controller, 'checkMapLayerDependencies').mockImplementation(
      async (req, reply) => {
        const { mapId, layerId } = req.params;
        reply.send({
          hasDependencies: true,
          dependencies: {
            Layer: {
              key: layerId,
              datalayer_id: 'datalayer-123',
              configuration: { name: 'Test Layer' },
              actions: 'remove',
              Map: {
                id: mapId,
                name: 'Mock Map',
                created_at: '2026-01-19T16:12:11.295Z',
                updated_at: '2026-01-19T16:12:11.295Z',
                actions: 'remove',
                Reports: [
                  {
                    id: 'report-1',
                    name: 'Report 1',
                    layers: [layerId],
                    created_at: '2026-01-22T15:23:24.941Z',
                    updated_at: '2026-01-22T15:26:16.136Z',
                    actions: 'remove',
                  },
                ],
              },
            },
          },
        });
      }
    );

    vi.spyOn(controller, 'getPublishCategories').mockImplementation(
      async (req, reply) => {
        reply.send([
          { id: '1', name: 'Category 1', description: 'Description 1' },
          { id: '2', name: 'Category 2', description: 'Description 2' },
        ]);
      }
    );

    vi.spyOn(controller, 'publishMap').mockImplementation(
      async (req, reply) => {
        reply.code(200).send({
          success: true,
          message: 'Map published successfully',
        });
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
        authorization: fakeBearerToken,
      },
      payload: {
        name: 'Test Map',
        map_image: 'imagen',
        description: 'Prueba',
        scope: 'PUBLIC',
        style_url: '550e8400-e29b-41d4-a716-446655440000',
        layers: [],
        plots: [],
        municipalities: [],
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Map',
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
        authorization: fakeBearerToken,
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
  });

  test('GET /maps/:mapId calls getMapById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/maps/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: fakeBearerToken,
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

  test('GET /maps/:mapId allow access if user has User role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/maps/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: fakeBearerToken,
      },
    });

    expect(response.statusCode).toBe(200);
  });

  test('GET /maps calls listMaps controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/maps',
      headers: {
        authorization: fakeBearerToken,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: [
        {
          id: '123e4567-e29b-41d4-a716-446655440000',
          name: 'Mock Map',
          data: 'imagen',
          description: 'Prueba',
          scope: 'PUBLIC',
          layers: [],
          plots: [],
        },
      ],
      pagination: {
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    });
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
        authorization: fakeBearerToken,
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
        authorization: fakeBearerToken,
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
        authorization: fakeBearerToken,
      },
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBeDefined();
  });

  describe('GET /maps/name/:name', () => {
    test('calls getMapByName controller and returns Map', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/maps/name/test-map',
        headers: {
          authorization: fakeBearerToken,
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
          authorization: fakeBearerToken,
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
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ error: 'Bad Request' });
    });
  });

  describe('GET /maps/:mapId/image', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const exportData = {
      format: 'png',
      width: 800,
      height: 600,
      legend: false,
    };
    const exportDataString = JSON.stringify(exportData);

    test('calls exportMapImage controller and returns an image', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/image?exportData=${encodeURIComponent(
          exportDataString
        )}`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toBe('image/png');
      expect(response.headers['content-disposition']).toBe(
        'attachment; filename="map-export.png"'
      );
      expect(response.rawPayload).toEqual(Buffer.from('fake-png-data'));

      expect(controller.exportMapImage).toHaveBeenCalled();
    });

    test('returns 400 if exportData is missing', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/image`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({
        error: 'Bad Request',
      });
    });
  });

  describe('GET /maps/:mapId/reports/:reportId/instances/:instanceId/file', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const reportId = '456e4567-e89b-12d3-a456-426614174001';
    const instanceId = '789e4567-e89b-12d3-a456-426614174002';

    test('allows Technician to download instance file', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.TECHNICIAN],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/reports/${reportId}/instances/${instanceId}/file`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toBe('application/octet-stream');
      expect(response.headers['content-disposition']).toBe(
        `attachment; filename="report-${instanceId}.pdf"`
      );
      expect(response.rawPayload).toEqual(Buffer.from('PDF content'));
      expect(controller.getInstanceFile).toHaveBeenCalled();
    });

    test('allows Admin to download instance file', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.ADMIN],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/reports/${reportId}/instances/${instanceId}/file`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(controller.getInstanceFile).toHaveBeenCalled();
    });

    test('allows access if user does not have Technician or Admin role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.USER],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/reports/${reportId}/instances/${instanceId}/file`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(controller.getInstanceFile).toHaveBeenCalled();
    });
  });

  describe('GET /maps/:mapId/check-dependencies', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';

    test('calls checkMapDependencies controller and returns dependencies with hasDependencies true', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.TECHNICIAN],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-dependencies`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        hasDependencies: true,
        dependencies: {
          Map: {
            id: mapId,
            name: 'Mock Map',
            Reports: [{ id: 'report-1', name: 'Report 1' }],
            Plots: [],
            Municipalities: [],
          },
        },
      });
      expect(controller.checkMapDependencies).toHaveBeenCalled();
    });

    test('allows Admin to check map dependencies', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.ADMIN],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-dependencies`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(controller.checkMapDependencies).toHaveBeenCalled();
    });

    test('denies access if user does not have Technician or Admin role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.USER],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-dependencies`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
    });

    test('denies access if no authorization header is provided', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-dependencies`,
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({
        error: 'Missing token',
      });
    });
  });

  describe('GET /maps/:mapId/check-layer-dependencies/:layerId', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const layerId = '223e4567-e89b-12d3-a456-426614174001';

    test('allows Technician to check map layer dependencies', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.TECHNICIAN],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-layer-dependencies/${layerId}`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        hasDependencies: true,
        dependencies: {
          Layer: {
            key: layerId,
            datalayer_id: 'datalayer-123',
            configuration: { name: 'Test Layer' },
            actions: 'remove',
            Map: {
              id: mapId,
              name: 'Mock Map',
              created_at: '2026-01-19T16:12:11.295Z',
              updated_at: '2026-01-19T16:12:11.295Z',
              actions: 'remove',
              Reports: [
                {
                  id: 'report-1',
                  name: 'Report 1',
                  layers: [layerId],
                  created_at: '2026-01-22T15:23:24.941Z',
                  updated_at: '2026-01-22T15:26:16.136Z',
                  actions: 'remove',
                },
              ],
            },
          },
        },
      });
      expect(controller.checkMapLayerDependencies).toHaveBeenCalled();
    });

    test('allows Admin to check map layer dependencies', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.ADMIN],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-layer-dependencies/${layerId}`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(controller.checkMapLayerDependencies).toHaveBeenCalled();
    });

    test('denies access if user does not have Technician or Admin role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.USER],
      });

      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-layer-dependencies/${layerId}`,
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
    });

    test('denies access if no authorization header is provided', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/maps/${mapId}/check-layer-dependencies/${layerId}`,
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({
        error: 'Missing token',
      });
    });
  });

  describe('GET /maps/publish/categories', () => {
    it('should return 200 with categories list', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/maps/publish/categories',
        headers: {
          authorization: fakeBearerToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const payload = JSON.parse(response.payload);
      expect(Array.isArray(payload)).toBe(true);
      expect(payload).toHaveLength(2);
      expect(payload[0]).toHaveProperty('id');
      expect(payload[0]).toHaveProperty('name');
      expect(payload[0]).toHaveProperty('description');
    });

    it('should return 401 if no token is provided', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/maps/publish/categories',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /maps/:mapId/publish', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const exportData = JSON.stringify({
      format: 'png',
      width: 800,
      height: 600,
    });

    test('allows Technician to publish a map', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.TECHNICIAN],
      });

      const response = await server.inject({
        method: 'POST',
        url: `/maps/${mapId}/publish?exportData=${encodeURIComponent(exportData)}`,
        headers: {
          authorization: fakeBearerToken,
        },
        payload: {
          name: 'Test Publication',
          description: 'Test description',
          categories: 'category-1',
          licence: 'EUPL-1.2',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        message: 'Map published successfully',
      });
      expect(controller.publishMap).toHaveBeenCalled();
    });

    test('denies access if user does not have Technician or Admin role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: [Roles.USER],
      });

      const response = await server.inject({
        method: 'POST',
        url: `/maps/${mapId}/publish?exportData=${encodeURIComponent(exportData)}`,
        headers: {
          authorization: fakeBearerToken,
        },
        payload: {
          name: 'Test Publication',
          description: 'Test description',
          categories: 'category-1',
          licence: 'EUPL-1.2',
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
    });

    test('denies access if no authorization header is provided', async () => {
      const response = await server.inject({
        method: 'POST',
        url: `/maps/${mapId}/publish?exportData=${encodeURIComponent(exportData)}`,
        payload: {
          name: 'Test Publication',
          description: 'Test description',
          categories: 'category-1',
          licence: 'EUPL-1.2',
        },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({
        error: 'Missing token',
      });
    });
  });
});

describe('mapRoutes - Route Registration', () => {
  it('should register all map routes with correct configurations', async () => {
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

    await mapRoutes(mockServer);

    expect(mockPost).toHaveBeenCalledTimes(2);
    expect(mockGet).toHaveBeenCalledTimes(10);
    expect(mockPut).toHaveBeenCalledTimes(1);
    expect(mockDelete).toHaveBeenCalledTimes(1);

    const postCall = mockPost.mock.calls[0];
    expect(postCall[0]).toBe('/maps');
    expect(postCall[1]).toHaveProperty('preValidation');
    expect(postCall[1].preValidation).toHaveLength(1);
    expect(postCall[1]).toHaveProperty('schema');
    expect(postCall[2]).toBe(createMap);

    const postCall1 = mockPost.mock.calls[1];
    expect(postCall1[0]).toBe('/maps/:mapId/publish');
    expect(postCall1[1]).toHaveProperty('preValidation');
    expect(postCall1[1].preValidation).toHaveLength(1);
    expect(postCall1[1]).toHaveProperty('schema');
    expect(postCall1[2]).toBe(publishMap);

    const getCall0 = mockGet.mock.calls[0];
    expect(getCall0[0]).toBe('/maps/:mapId');
    expect(getCall0[1]).toHaveProperty('schema');
    expect(getCall0[2]).toBe(getMapById);

    const getCall1 = mockGet.mock.calls[1];
    expect(getCall1[0]).toBe('/maps');
    expect(getCall1[1]).toHaveProperty('schema');
    expect(getCall1[2]).toBe(listMaps);

    const putCall = mockPut.mock.calls[0];
    expect(putCall[0]).toBe('/maps/:mapId');
    expect(putCall[1]).toHaveProperty('preValidation');
    expect(putCall[1].preValidation).toHaveLength(1);
    expect(putCall[1]).toHaveProperty('schema');
    expect(putCall[2]).toBe(updateMap);

    const deleteCall = mockDelete.mock.calls[0];
    expect(deleteCall[0]).toBe('/maps/:mapId');
    expect(deleteCall[1]).toHaveProperty('preValidation');
    expect(deleteCall[1].preValidation).toHaveLength(1);
    expect(deleteCall[1]).toHaveProperty('schema');
    expect(deleteCall[2]).toBe(deleteMap);

    const getCall2 = mockGet.mock.calls[2];
    expect(getCall2[0]).toBe('/maps/name/:name');
    expect(getCall2[1]).toHaveProperty('preValidation');
    expect(getCall2[1].preValidation).toHaveLength(1);
    expect(getCall2[1]).toHaveProperty('schema');
    expect(getCall2[2]).toBe(getMapByName);

    const getCall3 = mockGet.mock.calls[3];
    expect(getCall3[0]).toBe('/maps/:mapId/image');
    expect(getCall3[1]).toHaveProperty('schema');
    expect(getCall3[2]).toBe(exportMapImage);

    const getCall4 = mockGet.mock.calls[4];
    expect(getCall4[0]).toBe('/maps/:mapId/data');
    expect(getCall4[1]).toHaveProperty('schema');
    expect(getCall4[2]).toBe(exportMapData);

    const getCall5 = mockGet.mock.calls[5];
    expect(getCall5[0]).toBe(
      '/maps/:mapId/reports/:reportId/instances/:instanceId/file'
    );
    expect(getCall5[1]).toHaveProperty('schema');
    expect(getCall5[2]).toBe(getInstanceFile);

    const getCall6 = mockGet.mock.calls[6];
    expect(getCall6[0]).toBe('/maps/:mapId/check-dependencies');
    expect(getCall6[1]).toHaveProperty('preValidation');
    expect(getCall6[1].preValidation).toHaveLength(1);
    expect(getCall6[1]).toHaveProperty('schema');
    expect(getCall6[2]).toBe(checkMapDependencies);

    const getCall7 = mockGet.mock.calls[7];
    expect(getCall7[0]).toBe('/maps/:mapId/check-layer-dependencies/:layerId');
    expect(getCall7[1]).toHaveProperty('preValidation');
    expect(getCall7[1].preValidation).toHaveLength(1);
    expect(getCall7[1]).toHaveProperty('schema');
    expect(getCall7[2]).toBe(checkMapLayerDependencies);

    const getCall8 = mockGet.mock.calls[8];
    expect(getCall8[0]).toBe('/maps/:mapId/check-plot-dependencies/:plotId');
    expect(getCall8[1]).toHaveProperty('preValidation');
    expect(getCall8[1].preValidation).toHaveLength(1);
    expect(getCall8[1]).toHaveProperty('schema');
    expect(getCall8[2]).toBe(checkMapPlotDependencies);

    const getCall9 = mockGet.mock.calls[9];
    expect(getCall9[0]).toBe('/maps/publish/categories');
    expect(getCall9[1]).toHaveProperty('preValidation');
    expect(getCall9[1].preValidation).toHaveLength(1);
    expect(getCall9[1]).toHaveProperty('schema');
    expect(getCall9[2]).toBe(getPublishCategories);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(9);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
  });
});

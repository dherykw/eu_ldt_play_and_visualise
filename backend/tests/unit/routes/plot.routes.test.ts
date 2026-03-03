// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import Fastify, { FastifyInstance } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/plot.controller';
import {
  checkPlotDependencies,
  createPlot,
  deletePlot,
  exportPlotAsDataFile,
  exportPlotAsImage,
  findDataLayerByName,
  listPlotById,
  listPlots,
  updatePlot,
} from '../../../src/controllers/plot.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { plotRoutes } from '../../../src/routes/plot.routes';
import { Roles } from '../../../src/types/roles.enum';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

const FAKE_TOKEN = `Bearer fake-token-${Date.now()}`;

describe('plotRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();
    process.env.JWT_SECRET = 'test-secret';

    vi.clearAllMocks();

    vi.spyOn(controller, 'createPlot').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
            .send({ error: 'Bad Request', details: 'DataLayer not found' });
        }
        return reply.code(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send({
          id: '123e4567-e89b-12d3-a456-426614174001',
          name: req.body.name,
          configuration: req.body.configuration,
          dataLayerId: req.params.dataLayerId,
          plotType: req.body.plotType,
        });
      }
    );

    vi.spyOn(controller, 'listPlots').mockImplementation(async (req, reply) => {
      if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
        return reply
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'Bad Request', details: 'DataLayer not found' });
      }
      if (req.query.filters && req.query.filters === 'invalid-json') {
        return reply
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'Invalid filters format', details: 'Invalid JSON' });
      }
      return reply.send({
        data: [
          {
            id: '123e4567-e89b-12d3-a456-426614174001',
            name: 'Mock Plot 1',
            configuration: {},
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

    vi.spyOn(controller, 'listPlotById').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
            .send({ error: 'Bad Request', details: 'DataLayer not found' });
        }
        if (req.params.plotId === '123e4567-e89b-12d3-a456-426614174002') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
            .send({ error: 'Plot not found', details: 'Plot not found' });
        }
        return reply.send({
          id: req.params.plotId,
          name: 'Mock Plot',
          configuration: {},
        });
      }
    );

    vi.spyOn(controller, 'findDataLayerByName').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
            .send({ error: 'Bad Request', details: 'DataLayer not found' });
        }
        if (req.params.plotName === 'non-existent-plot') {
          return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([]);
        }
        return reply.send([
          {
            id: '123e4567-e89b-12d3-a456-426614174003',
            name: req.params.plotName,
            configuration: {},
          },
        ]);
      }
    );

    vi.spyOn(controller, 'updatePlot').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
            .send({ error: 'Bad Request', details: 'DataLayer not found' });
        }
        if (req.params.plotId === '123e4567-e89b-12d3-a456-426614174002') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
            .send({ error: 'Plot not found', details: 'Plot not found' });
        }
        if (typeof req.body.name !== 'string') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
            .send({ error: 'Bad Request', details: 'Invalid request body' });
        }
        return reply.send({
          id: req.params.plotId,
          name: req.body.name,
          configuration: req.body.configuration,
          plotType: req.body.plotType,
        });
      }
    );

    vi.spyOn(controller, 'exportPlotAsDataFile').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
            .send({ error: 'Not Found', details: 'DataLayer not found' });
        }
        if (req.params.plotId === '123e4567-e89b-12d3-a456-426614174002') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
            .send({ error: 'Not Found', details: 'Plot not found' });
        }
        if (!req.query.format) {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
            .send({ error: 'Bad Request', details: 'Format is required' });
        }
        if (!['json', 'csv', 'xml'].includes(req.query.format)) {
          return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
            error: 'Invalid format',
            details: `Unsupported format: ${req.query.format}`,
          });
        }
        return reply
          .header(
            'Content-Type',
            `application/${req.query.format}; charset=utf-8`
          )
          .header(
            'Content-Disposition',
            `attachment; filename="plot-data.${req.query.format}"`
          )
          .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
          .send('mock-data-content');
      }
    );

    vi.spyOn(controller, 'exportPlotAsImage').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
            .send({ error: 'Error exporting plot as image' });
        }
        if (req.params.plotId === '123e4567-e89b-12d3-a456-426614174002') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR)
            .send({ error: 'Error exporting plot as image' });
        }
        const format = req.query.format ?? 'png';
        const mimeTypes: Record<string, string> = {
          png: 'image/png',
          jpeg: 'image/jpeg',
          svg: 'image/svg+xml',
        };
        const extensions: Record<string, string> = {
          png: 'png',
          jpeg: 'jpg',
          svg: 'svg',
        };
        return reply
          .header('Content-Type', mimeTypes[format])
          .header(
            'Content-Disposition',
            `attachment; filename="plot_${req.params.plotId}.${extensions[format]}"`
          )
          .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
          .send(Buffer.from('mock-image-data'));
      }
    );

    vi.spyOn(controller, 'checkPlotDependencies').mockImplementation(
      async (req, reply) => {
        if (req.params.dataLayerId === '123e4567-e89b-12d3-a456-426614174999') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
            .send({ error: 'DataLayer not found' });
        }
        if (req.params.plotId === '123e4567-e89b-12d3-a456-426614174002') {
          return reply
            .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
            .send({ error: 'Plot not found' });
        }
        return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
          hasDependencies: true,
          dependencies: {
            Plot: {
              id: req.params.plotId,
              name: 'Mock Plot',
              plot_type: 'SCATTER',
              created_at: new Date('2025-01-01'),
              updated_at: new Date('2025-01-02'),
              actions: 'REMOVE',
              Maps: [
                {
                  id: 'map1',
                  name: 'Map 1',
                  style_url: 'http://example.com/style.json',
                  created_at: new Date('2025-01-01'),
                  updated_at: new Date('2025-01-02'),
                  actions: 'DISASSOCIATE',
                },
              ],
            },
          },
        });
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Technician'],
      sub: 'owner-id',
    });

    await server.register(authPlugin);
    await server.register(plotRoutes);
    await server.ready();
  });

  describe('POST /dataLayers/:dataLayerId/plots', () => {
    test('denies access if user does not have Technician or Administrator role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
        sub: 'owner-id',
      });

      const response = await server.inject({
        method: 'POST',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots',
        headers: {
          authorization: FAKE_TOKEN,
        },
        payload: {
          name: 'Test Plot',
          configuration: {},
          associationType: 'ELEMENT',
          plotType: 'SCATTERPLOT',
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.createPlot).not.toHaveBeenCalled();
    });

    test('returns 400 if dataLayerId is invalid', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/dataLayers/invalid-uuid/plots',
        headers: {
          authorization: FAKE_TOKEN,
        },
        payload: {
          name: 'Test Plot',
          configuration: {},
          associationType: 'ELEMENT',
          plotType: 'SCATTERPLOT',
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.createPlot).not.toHaveBeenCalled();
    });
  });

  describe('GET /dataLayers/:dataLayerId/plots', () => {
    test('calls listPlots controller and returns plot list', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.json()).toEqual({
        data: [
          {
            id: '123e4567-e89b-12d3-a456-426614174001',
            name: 'Mock Plot 1',
            configuration: {},
          },
        ],
        pagination: {
          total: 1,
          page: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
      expect(controller.listPlots).toHaveBeenCalled();
    });

    test('denies access if user does not have Technician or Administrator role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
        sub: 'owner-id',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
    });

    test('returns 400 if dataLayerId is invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/invalid-uuid/plots',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
    });

    test('returns 400 if filters are invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots?filters=invalid-json',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toEqual({
        error: 'Invalid filters format',
        details: 'Invalid JSON',
      });
      expect(controller.listPlots).toHaveBeenCalled();
    });

    test('returns 400 if DataLayer not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174999/plots',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toEqual({
        error: 'Bad Request',
        details: 'DataLayer not found',
      });
      expect(controller.listPlots).toHaveBeenCalled();
    });
  });

  describe('GET /dataLayers/:dataLayerId/plots/:plotId', () => {
    test('calls listPlotById controller and returns plot', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.json()).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174001',
        name: 'Mock Plot',
        configuration: {},
      });
      expect(controller.listPlotById).toHaveBeenCalled();
    });

    test('denies access if user does not have Technician or Administrator role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
        sub: 'owner-id',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
    });

    test('returns 400 if dataLayerId or plotId is invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/invalid-uuid/plots/invalid-uuid',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
    });

    test('returns 404 if plot is not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174002',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND);
      expect(response.json()).toEqual({
        error: 'Plot not found',
        details: 'Plot not found',
      });
      expect(controller.listPlotById).toHaveBeenCalled();
    });

    test('returns 400 if DataLayer not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174999/plots/123e4567-e89b-12d3-a456-426614174001',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toEqual({
        error: 'Bad Request',
        details: 'DataLayer not found',
      });
      expect(controller.listPlotById).toHaveBeenCalled();
    });
  });

  describe('GET /dataLayers/:dataLayerId/plots/name/:plotName', () => {
    test('denies access if user does not have Technician or Administrator role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
        sub: 'owner-id',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/name/TestPlot',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.findDataLayerByName).not.toHaveBeenCalled();
    });

    test('returns 400 if dataLayerId or plotName is invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/invalid-uuid/plots/name/invalid-name',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.findDataLayerByName).not.toHaveBeenCalled();
    });

    test('returns 200 with empty array if plot is not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/name/non-existent-plot',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.json()).toEqual([]);
      expect(controller.findDataLayerByName).toHaveBeenCalled();
    });

    test('returns 400 if DataLayer not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174999/plots/name/TestPlot',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toEqual({
        error: 'Bad Request',
        details: 'DataLayer not found',
      });
      expect(controller.findDataLayerByName).toHaveBeenCalled();
    });
  });

  describe('GET /dataLayers/:dataLayerId/plots/:plotId/export', () => {
    test('denies access if user does not have Technician or Administrator role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
        sub: 'owner-id',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export?format=json',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.exportPlotAsDataFile).not.toHaveBeenCalled();
    });

    test('exports plot data successfully in JSON format', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export?format=json',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.headers['content-type']).toBe(
        'application/json; charset=utf-8'
      );
      expect(response.headers['content-disposition']).toBe(
        'attachment; filename="plot-data.json"'
      );
      expect(controller.exportPlotAsDataFile).toHaveBeenCalled();
    });

    test('exports plot data successfully in CSV format', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export?format=csv',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.headers['content-type']).toBe(
        'application/csv; charset=utf-8'
      );
      expect(controller.exportPlotAsDataFile).toHaveBeenCalled();
    });

    test('exports plot data successfully in XML format', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export?format=xml',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.headers['content-type']).toBe(
        'application/xml; charset=utf-8'
      );
      expect(controller.exportPlotAsDataFile).toHaveBeenCalled();
    });

    test('returns 400 for invalid format', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export?format=invalid',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.exportPlotAsDataFile).not.toHaveBeenCalled();
    });

    test('returns 404 if DataLayer not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174999/plots/123e4567-e89b-12d3-a456-426614174001/export?format=json',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND);
      expect(response.json()).toEqual({
        error: 'Not Found',
        details: 'DataLayer not found',
      });
      expect(controller.exportPlotAsDataFile).toHaveBeenCalled();
    });

    test('returns 404 if Plot not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174002/export?format=json',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND);
      expect(response.json()).toEqual({
        error: 'Not Found',
        details: 'Plot not found',
      });
      expect(controller.exportPlotAsDataFile).toHaveBeenCalled();
    });
  });

  describe('GET /dataLayers/:dataLayerId/plots/:plotId/export/image', () => {
    test('denies access if user does not have Technician or Administrator role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
        sub: 'owner-id',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export/image?format=png',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.exportPlotAsImage).not.toHaveBeenCalled();
    });

    test('exports plot as PNG image successfully', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export/image?format=png',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.headers['content-type']).toBe('image/png');
      expect(response.headers['content-disposition']).toContain(
        'attachment; filename="plot_123e4567-e89b-12d3-a456-426614174001.png"'
      );
      expect(controller.exportPlotAsImage).toHaveBeenCalled();
    });

    test('exports plot as JPEG image successfully', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export/image?format=jpeg',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.headers['content-type']).toBe('image/jpeg');
      expect(response.headers['content-disposition']).toContain('.jpg"');
      expect(controller.exportPlotAsImage).toHaveBeenCalled();
    });

    test('exports plot as SVG image successfully', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export/image?format=svg',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.headers['content-type']).toBe('image/svg+xml');
      expect(response.headers['content-disposition']).toContain('.svg"');
      expect(controller.exportPlotAsImage).toHaveBeenCalled();
    });

    test('returns 400 for invalid image format', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/export/image?format=pdf',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.exportPlotAsImage).not.toHaveBeenCalled();
    });

    test('returns 500 if error occurs during image export', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174999/plots/123e4567-e89b-12d3-a456-426614174001/export/image?format=png',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(response.json()).toEqual({
        error: 'Error exporting plot as image',
      });
      expect(controller.exportPlotAsImage).toHaveBeenCalled();
    });

    test('returns 500 if Plot not found during image export', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174002/export/image?format=png',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(
        HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
      );
      expect(response.json()).toEqual({
        error: 'Error exporting plot as image',
      });
      expect(controller.exportPlotAsImage).toHaveBeenCalled();
    });
  });

  describe('GET /dataLayers/:dataLayerId/plots/:plotId/check-dependencies', () => {
    test('denies access if user does not have Technician or Administrator role', async () => {
      vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
        roles: ['User'],
        sub: 'owner-id',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.checkPlotDependencies).not.toHaveBeenCalled();
    });

    test('returns 400 if dataLayerId is invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/invalid-uuid/plots/123e4567-e89b-12d3-a456-426614174001/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.checkPlotDependencies).not.toHaveBeenCalled();
    });

    test('returns 400 if plotId is invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/invalid-uuid/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.checkPlotDependencies).not.toHaveBeenCalled();
    });

    test('returns 404 if dataLayerId does not exist', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174999/plots/123e4567-e89b-12d3-a456-426614174001/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND);
      expect(response.json()).toMatchObject({
        error: 'DataLayer not found',
      });
      expect(controller.checkPlotDependencies).toHaveBeenCalled();
    });

    test('returns 404 if plotId does not exist', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174002/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND);
      expect(response.json()).toMatchObject({
        error: 'Plot not found',
      });
      expect(controller.checkPlotDependencies).toHaveBeenCalled();
    });

    test('returns 200 with dependencies if plot has dependencies', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      const data = response.json();
      expect(data).toMatchObject({
        hasDependencies: true,
        dependencies: {
          Plot: {
            id: '123e4567-e89b-12d3-a456-426614174001',
            name: 'Mock Plot',
            plot_type: 'SCATTER',
          },
        },
      });
      expect(data.dependencies.Plot.Maps).toHaveLength(1);
      expect(data.dependencies.Plot.Maps[0].id).toBe('map1');
      expect(controller.checkPlotDependencies).toHaveBeenCalled();
    });

    test('returns 200 with hasDependencies set to true when plot has dependencies', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174001/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      const data = response.json();
      expect(data.hasDependencies).toBe(true);
      expect(data.dependencies).not.toBeNull();
      expect(controller.checkPlotDependencies).toHaveBeenCalled();
    });
  });
});

describe('plotRoutes - Route Registration', () => {
  it('should register all plot routes with correct configurations', async () => {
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

    await plotRoutes(mockServer);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(6);
    expect(mockPut).toHaveBeenCalledTimes(1);
    expect(mockDelete).toHaveBeenCalledTimes(1);

    const postCall = mockPost.mock.calls[0];
    expect(postCall[0]).toBe('/dataLayers/:dataLayerId/plots');
    expect(postCall[1]).toHaveProperty('preValidation');
    expect(postCall[1].preValidation).toHaveLength(1);
    expect(postCall[1]).toHaveProperty('schema');
    expect(postCall[2]).toBe(createPlot);

    const getCall0 = mockGet.mock.calls[0];
    expect(getCall0[0]).toBe('/dataLayers/:dataLayerId/plots');
    expect(getCall0[1]).toHaveProperty('preValidation');
    expect(getCall0[1].preValidation).toHaveLength(1);
    expect(getCall0[1]).toHaveProperty('schema');
    expect(getCall0[2]).toBe(listPlots);

    const getCall1 = mockGet.mock.calls[1];
    expect(getCall1[0]).toBe('/dataLayers/:dataLayerId/plots/:plotId');
    expect(getCall1[1]).toHaveProperty('preValidation');
    expect(getCall1[1].preValidation).toHaveLength(1);
    expect(getCall1[1]).toHaveProperty('schema');
    expect(getCall1[2]).toBe(listPlotById);

    const getCall2 = mockGet.mock.calls[2];
    expect(getCall2[0]).toBe('/dataLayers/:dataLayerId/plots/name/:plotName');
    expect(getCall2[1]).toHaveProperty('preValidation');
    expect(getCall2[1].preValidation).toHaveLength(1);
    expect(getCall2[1]).toHaveProperty('schema');
    expect(getCall2[2]).toBe(findDataLayerByName);

    const putCall = mockPut.mock.calls[0];
    expect(putCall[0]).toBe('/dataLayers/:dataLayerId/plots/:plotId');
    expect(putCall[1]).toHaveProperty('preValidation');
    expect(putCall[1].preValidation).toHaveLength(1);
    expect(putCall[1]).toHaveProperty('schema');
    expect(putCall[2]).toBe(updatePlot);

    const deleteCall = mockDelete.mock.calls[0];
    expect(deleteCall[0]).toBe('/dataLayers/:dataLayerId/plots/:plotId');
    expect(deleteCall[1]).toHaveProperty('preValidation');
    expect(deleteCall[1].preValidation).toHaveLength(1);
    expect(deleteCall[1]).toHaveProperty('schema');
    expect(deleteCall[2]).toBe(deletePlot);

    const getCall3 = mockGet.mock.calls[3];
    expect(getCall3[0]).toBe('/dataLayers/:dataLayerId/plots/:plotId/export');
    expect(getCall3[1]).toHaveProperty('preValidation');
    expect(getCall3[1].preValidation).toHaveLength(1);
    expect(getCall3[1]).toHaveProperty('schema');
    expect(getCall3[2]).toBe(exportPlotAsDataFile);

    const getCall4 = mockGet.mock.calls[4];
    expect(getCall4[0]).toBe(
      '/dataLayers/:dataLayerId/plots/:plotId/export/image'
    );
    expect(getCall4[1]).toHaveProperty('preValidation');
    expect(getCall4[1].preValidation).toHaveLength(1);
    expect(getCall4[1]).toHaveProperty('schema');
    expect(getCall4[2]).toBe(exportPlotAsImage);

    const getCall5 = mockGet.mock.calls[5];
    expect(getCall5[0]).toBe(
      '/dataLayers/:dataLayerId/plots/:plotId/check-dependencies'
    );
    expect(getCall5[1]).toHaveProperty('preValidation');
    expect(getCall5[1].preValidation).toHaveLength(1);
    expect(getCall5[1]).toHaveProperty('schema');
    expect(getCall5[2]).toBe(checkPlotDependencies);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(9);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
  });
});

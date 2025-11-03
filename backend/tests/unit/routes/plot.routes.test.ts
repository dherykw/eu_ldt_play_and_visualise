// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import Fastify from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/plot.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { plotRoutes } from '../../../src/routes/plot.routes';

describe('plotRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();
    process.env.JWT_SECRET = 'test-secret';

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
          associationType: req.body.associationType,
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
      return reply.send([
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          name: 'Mock Plot 1',
          configuration: {},
        },
      ]);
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
          associationType: req.body.associationType,
          plotType: req.body.plotType,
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(response.json()).toEqual([
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          name: 'Mock Plot 1',
          configuration: {},
        },
      ]);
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
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.listPlots).not.toHaveBeenCalled();
    });

    test('returns 400 if dataLayerId is invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/invalid-uuid/plots',
        headers: {
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.listPlots).not.toHaveBeenCalled();
    });

    test('returns 400 if filters are invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots?filters=invalid-json',
        headers: {
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.listPlotById).not.toHaveBeenCalled();
    });

    test('returns 400 if dataLayerId or plotId is invalid', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/invalid-uuid/plots/invalid-uuid',
        headers: {
          authorization: 'Bearer fake-token',
        },
      });

      expect(response.statusCode).toBe(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
      expect(response.json()).toMatchObject({
        error: 'Bad Request',
      });
      expect(controller.listPlotById).not.toHaveBeenCalled();
    });

    test('returns 404 if plot is not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/dataLayers/123e4567-e89b-12d3-a456-426614174000/plots/123e4567-e89b-12d3-a456-426614174002',
        headers: {
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
          authorization: 'Bearer fake-token',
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
});

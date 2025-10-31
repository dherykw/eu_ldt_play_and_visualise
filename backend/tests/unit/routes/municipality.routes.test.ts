// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import Fastify from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/municipality.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { municipalitiesRoutes } from '../../../src/routes/municipality.routes';

describe('municipalityRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    server = Fastify();

    vi.spyOn(controller, 'insertMunicipality').mockImplementation(
      async (req, reply) => {
        reply.code(201).send({
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: req.body.name,
          region: req.body.region,
          geographicalBoundary: req.body.geographicalBoundary,
          dataSources: (req.body.dataSources ?? []).map((id: string) => ({
            id,
            name: `Source for ${id}`,
          })),
        });
      }
    );

    vi.spyOn(controller, 'getAllMunicipalities').mockImplementation(
      async (req, reply) => {
        reply.send([
          {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Mock Municipality',
          },
        ]);
      }
    );

    vi.spyOn(controller, 'getMunicipalityById').mockImplementation(
      async (req, reply) => {
        reply.send({ id: req.params.id, name: 'Mock Municipality by Id' });
      }
    );

    vi.spyOn(controller, 'deleteMunicipalityById').mockImplementation(
      async (req, reply) => {
        reply.status(204).send();
      }
    );

    vi.spyOn(controller, 'updateMunicipalityById').mockImplementation(
      async (req, reply) => {
        reply.code(200).send({
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: req.body.name,
          region: req.body.region,
          geographicalBoundary: req.body.geographicalBoundary,
          dataSources: (req.body.dataSources ?? []).map((id: string) => ({
            id,
            name: `Source for ${id}`,
          })),
        });
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Admin'],
    });

    await server.register(authPlugin);

    await municipalitiesRoutes(server);

    await server.ready();
  });

  test('POST /municipalities calls insertMunicipality controller', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/municipalities',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        dataSources: [
          '550e8400-e29b-41d4-a716-446655440000',
          '550e8400-e29b-41d4-a716-446655440001',
        ],
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
      dataSources: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Source for 550e8400-e29b-41d4-a716-446655440000',
        },
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          name: 'Source for 550e8400-e29b-41d4-a716-446655440001',
        },
      ],
    });
    expect(controller.insertMunicipality).toHaveBeenCalled();
  });

  test('POST /municipalities denies access if user does not have Admin role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'POST',
      url: '/municipalities',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Unauthorized Municipality',
        region: 'No Access',
        geographicalBoundary: {
          minLatitude: 0,
          minLongitude: 0,
          maxLatitude: 0,
          maxLongitude: 0,
        },
        dataSources: [],
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.insertMunicipality).not.toHaveBeenCalled();
  });

  test('GET /municipalities calls getAllMunicipalities controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/municipalities',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([
      { id: '550e8400-e29b-41d4-a716-446655440000', name: 'Mock Municipality' },
    ]);
    expect(controller.getAllMunicipalities).toHaveBeenCalled();
  });

  test('GET /municipalities denies access if user does not have Admin role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/municipalities',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.getAllMunicipalities).not.toHaveBeenCalled();
  });

  test('GET /municipalities/:id calls getMunicipalityById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Mock Municipality by Id',
    });
    expect(controller.getMunicipalityById).toHaveBeenCalled();
  });

  test('GET /municipalities/:id denies access if user does not have Admin role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'GET',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.getMunicipalityById).not.toHaveBeenCalled();
  });

  test('DELETE /municipalities/:id calls deleteMunicipalityById controller', async () => {
    const response = await server.inject({
      method: 'DELETE',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(204);
    expect(controller.deleteMunicipalityById).toHaveBeenCalled();
  });

  test('DELETE /municipalities/:id denies access if user does not have Admin role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'DELETE',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.deleteMunicipalityById).not.toHaveBeenCalled();
  });

  test('UPDATE /municipalities/:id calls updateMunicipalityById controller', async () => {
    const response = await server.inject({
      method: 'PUT',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        dataSources: [
          '550e8400-e29b-41d4-a716-446655440000',
          '550e8400-e29b-41d4-a716-446655440001',
        ],
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
      dataSources: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Source for 550e8400-e29b-41d4-a716-446655440000',
        },
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          name: 'Source for 550e8400-e29b-41d4-a716-446655440001',
        },
      ],
    });
    expect(controller.updateMunicipalityById).toHaveBeenCalled();
  });

  test('UPDATE /municipalities/:id denies access if user does not have Admin role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const response = await server.inject({
      method: 'PUT',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        dataSources: [
          '550e8400-e29b-41d4-a716-446655440000',
          '550e8400-e29b-41d4-a716-446655440001',
        ],
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.updateMunicipalityById).not.toHaveBeenCalled();
  });
});

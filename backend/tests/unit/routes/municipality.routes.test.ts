// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import Fastify, { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import * as controller from '../../../src/controllers/municipality.controller';
import {
  checkMunicipalityDependencies,
  deleteMunicipalityById,
  getAllMunicipalities,
  getMunicipalityById,
  getMunicipalityByName,
  insertMunicipality,
  updateMunicipalityById,
} from '../../../src/controllers/municipality.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { municipalitiesRoutes } from '../../../src/routes/municipality.routes';
import { Roles } from '../../../src/types/roles.enum';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

const FAKE_TOKEN = `Bearer fake-token-${Date.now()}`;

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
        });
      }
    );

    vi.spyOn(controller, 'getAllMunicipalities').mockImplementation(
      async (req, reply) => {
        reply.send({
          data: [
            {
              id: '550e8400-e29b-41d4-a716-446655440000',
              name: 'Mock Municipality',
            },
          ],
          pagination: {
            total: 1,
            page: 1,
            pageSize: 10,
            totalPages: 1,
          },
        });
      }
    );

    vi.spyOn(controller, 'getMunicipalityById').mockImplementation(
      async (req, reply) => {
        reply.send({ id: req.params.id, name: 'Mock Municipality by Id' });
      }
    );

    vi.spyOn(controller, 'checkMunicipalityDependencies').mockImplementation(
      async (req, reply) => {
        reply.send({ hasDependencies: false, dependencies: null });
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
        authorization: FAKE_TOKEN,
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
        authorization: FAKE_TOKEN,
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
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  test('GET /municipalities calls getAllMunicipalities controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/municipalities',
      headers: {
        authorization: FAKE_TOKEN,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Mock Municipality',
        },
      ],
      pagination: {
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    });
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
        authorization: FAKE_TOKEN,
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  test('GET /municipalities/:id calls getMunicipalityById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: FAKE_TOKEN,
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
        authorization: FAKE_TOKEN,
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  test('DELETE /municipalities/:id calls deleteMunicipalityById controller', async () => {
    const response = await server.inject({
      method: 'DELETE',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: FAKE_TOKEN,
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
        authorization: FAKE_TOKEN,
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  test('UPDATE /municipalities/:id calls updateMunicipalityById controller', async () => {
    const response = await server.inject({
      method: 'PUT',
      url: '/municipalities/550e8400-e29b-41d4-a716-446655440000',
      headers: {
        authorization: FAKE_TOKEN,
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
        authorization: FAKE_TOKEN,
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
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
  });

  describe('GET /municipalities/:id/check-dependencies', () => {
    test('calls checkMunicipalityDependencies controller with correct path', async () => {
      const municipalityId = '123e4567-e89b-12d3-a456-426614174000';

      const response = await server.inject({
        method: 'GET',
        url: `/municipalities/${municipalityId}/check-dependencies`,
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(controller.checkMunicipalityDependencies).toHaveBeenCalled();
    });

    test('GET /municipalities/:id/check-dependencies returns dependencies when they exist', async () => {
      const mockDependencies = {
        Municipality: {
          Maps: [
            {
              id: 'map-1',
              name: 'Map 1',
            },
          ],
        },
      };

      vi.mocked(controller.checkMunicipalityDependencies).mockImplementation(
        async (req, reply) => {
          reply.send({
            hasDependencies: true,
            dependencies: mockDependencies,
          });
        }
      );

      const response = await server.inject({
        method: 'GET',
        url: '/municipalities/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      const responseBody = response.json();
      expect(responseBody.hasDependencies).toBe(true);
      expect(responseBody.dependencies).toEqual(mockDependencies);
      expect(controller.checkMunicipalityDependencies).toHaveBeenCalled();
    });

    test('GET /municipalities/:id/check-dependencies returns no dependencies when empty', async () => {
      vi.mocked(controller.checkMunicipalityDependencies).mockImplementation(
        async (req, reply) => {
          reply.send({
            hasDependencies: false,
            dependencies: null,
          });
        }
      );

      const response = await server.inject({
        method: 'GET',
        url: '/municipalities/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(200);
      const responseBody = response.json();
      expect(responseBody.hasDependencies).toBe(false);
      expect(responseBody.dependencies).toBeNull();
      expect(controller.checkMunicipalityDependencies).toHaveBeenCalled();
    });

    test('GET /municipalities/:id/check-dependencies denies access if user does not have proper role', async () => {
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        roles: ['User'],
      });

      vi.mocked(controller.checkMunicipalityDependencies).mockClear();

      const response = await server.inject({
        method: 'GET',
        url: '/municipalities/123e4567-e89b-12d3-a456-426614174000/check-dependencies',
        headers: {
          authorization: FAKE_TOKEN,
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({
        error: 'Forbidden: insufficient permissions',
      });
      expect(controller.checkMunicipalityDependencies).not.toHaveBeenCalled();
    });
  });
});

describe('municipalitiesRoutes - Route Registration', () => {
  it('should register all municipality routes with correct configurations', async () => {
    const mockPost = vi.fn();
    const mockGet = vi.fn();
    const mockDelete = vi.fn();
    const mockPut = vi.fn();
    const mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

    const mockServer = {
      post: mockPost,
      get: mockGet,
      delete: mockDelete,
      put: mockPut,
      authorizeRoles: mockAuthorizeRoles,
    } as unknown as FastifyInstanceWithAuth;

    await municipalitiesRoutes(mockServer);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(4);
    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(mockPut).toHaveBeenCalledTimes(1);

    const postCall = mockPost.mock.calls[0];
    expect(postCall[0]).toBe('/municipalities');
    expect(postCall[1]).toHaveProperty('preValidation');
    expect(postCall[1].preValidation).toHaveLength(1);
    expect(postCall[1]).toHaveProperty('schema');
    expect(postCall[2]).toBe(insertMunicipality);

    const getCall0 = mockGet.mock.calls[0];
    expect(getCall0[0]).toBe('/municipalities');
    expect(getCall0[1]).toHaveProperty('preValidation');
    expect(getCall0[1].preValidation).toHaveLength(1);
    expect(getCall0[1]).toHaveProperty('schema');
    expect(getCall0[2]).toBe(getAllMunicipalities);

    const getCall1 = mockGet.mock.calls[1];
    expect(getCall1[0]).toBe('/municipalities/:id');
    expect(getCall1[1]).toHaveProperty('preValidation');
    expect(getCall1[1].preValidation).toHaveLength(1);
    expect(getCall1[1]).toHaveProperty('schema');
    expect(getCall1[2]).toBe(getMunicipalityById);

    const deleteCall = mockDelete.mock.calls[0];
    expect(deleteCall[0]).toBe('/municipalities/:id');
    expect(deleteCall[1]).toHaveProperty('preValidation');
    expect(deleteCall[1].preValidation).toHaveLength(1);
    expect(deleteCall[1]).toHaveProperty('schema');
    expect(deleteCall[2]).toBe(deleteMunicipalityById);

    const putCall = mockPut.mock.calls[0];
    expect(putCall[0]).toBe('/municipalities/:id');
    expect(putCall[1]).toHaveProperty('preValidation');
    expect(putCall[1].preValidation).toHaveLength(1);
    expect(putCall[1]).toHaveProperty('schema');
    expect(putCall[2]).toBe(updateMunicipalityById);

    const getCall2 = mockGet.mock.calls[2];
    expect(getCall2[0]).toBe('/municipalities/name/:name');
    expect(getCall2[1]).toHaveProperty('preValidation');
    expect(getCall2[1].preValidation).toHaveLength(1);
    expect(getCall2[1]).toHaveProperty('schema');
    expect(getCall2[2]).toBe(getMunicipalityByName);

    const getCall3 = mockGet.mock.calls[3];
    expect(getCall3[0]).toBe('/municipalities/:id/check-dependencies');
    expect(getCall3[1]).toHaveProperty('preValidation');
    expect(getCall3[1].preValidation).toHaveLength(1);
    expect(getCall3[1]).toHaveProperty('schema');
    expect(getCall3[2]).toBe(checkMunicipalityDependencies);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(7);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([Roles.ADMIN]);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
  });
});

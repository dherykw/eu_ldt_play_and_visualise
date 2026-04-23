// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
    checkMunicipalityDependencies,
    deleteMunicipalityById,
    getAllMunicipalities,
    getMunicipalityById,
    getMunicipalityByName,
    insertMunicipality,
    updateMunicipalityById,
} from '../../../src/controllers/municipality.controller';
import { authProvider } from '../../../src/providers/provider-resolver';
import { getAssetByDataId } from '../../../src/services/asset.service';
import {
    checkMunicipalityDependenciesService,
    deleteMunicipality,
    findMunicipalityById,
    findMunicipalityByNameService,
    insertMunicipalityBBDD,
    listMunicipalities,
    updateMunicipality,
} from '../../../src/services/municipality.service';
import {
    MunicipalityBody,
    MunicipalityParams,
} from '../../../src/types/municipality.types';

import { FAKE_TOKEN } from '../../constants';

const fakeToken = FAKE_TOKEN;

vi.mock('../../../src/services/municipality.service', () => ({
  insertMunicipalityBBDD: vi.fn(),
  listMunicipalities: vi.fn(),
  findMunicipalityById: vi.fn(),
  deleteMunicipality: vi.fn(),
  updateMunicipality: vi.fn(),
  findMunicipalityByNameService: vi.fn(),
  checkMunicipalityDependenciesService: vi.fn(),
}));

vi.mock('../../../src/services/asset.service', () => ({
  getAssetByDataId: vi.fn(),
}));

vi.mock('../../../src/controllers/asset.controller', () => ({
  updateAsset: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/models/municipality.model.js', () => ({
  Municipality: {
    getAttributes: vi.fn(() => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      region: { type: { constructor: { name: 'STRING' } } },
    })),
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
});

const createMockRequest = () => ({
  raw: { context: {} },
  cookies: { access_token: fakeToken },
});

describe('municipalityController', () => {
  test('should return the municipality inserted', async () => {
    const requestBody: MunicipalityBody = {
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockMunicipality = {
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    const mockRequest: FastifyRequest<{ Body: MunicipalityBody }> = {
      ...createMockRequest(),
      body: requestBody,
    } as any;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(insertMunicipalityBBDD).mockResolvedValue(mockMunicipality);

    await insertMunicipality(mockRequest, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CREATED);
  });

  test('should return status 400 when mandatory information is missing', async () => {
    const invalidRequestBody = {
      name: '',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await insertMunicipality(
      { ...createMockRequest(), body: invalidRequestBody } as any,
      reply
    );

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error creating municipality',
      details:
        'Invalid request data. Please check required fields and data format.',
    });
  });

  test('should return status 500 on service error when inserting municipality', async () => {
    const requestBody: MunicipalityBody = {
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockRequest: FastifyRequest<{ Body: MunicipalityBody }> = {
      ...createMockRequest(),
      body: requestBody,
    } as any;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(insertMunicipalityBBDD).mockRejectedValue(new Error('DB error'));

    await insertMunicipality(mockRequest, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error creating municipality',
    });
  });

  test('should return status 409 when municipality name already exists', async () => {
    const requestBody: MunicipalityBody = {
      name: 'Existing Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockRequest: FastifyRequest<{ Body: MunicipalityBody }> = {
      ...createMockRequest(),
      body: requestBody,
    } as any;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(insertMunicipalityBBDD).mockRejectedValue(
      new Error('Municipality name already exists')
    );

    await insertMunicipality(mockRequest, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error creating municipality',
      details: 'A municipality with this name already exists',
    });
  });

  test('should return all municipalities with pagination when page and pageSize provided', async () => {
    const mockMunicipalities = [
      {
        dataValues: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Test Municipality1',
          region: 'Test Region1',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
      {
        dataValues: {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          name: 'Test Municipality2',
          region: 'Test Region2',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
        },
      },
    ];

    vi.mocked(listMunicipalities).mockResolvedValue({
      municipalities: mockMunicipalities,
      total: 2,
      page: 1,
      pageSize: 10,
    });
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
      roles: ['Admin'],
    });

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    const request = {
      ...createMockRequest(),
      query: { page: '1', pageSize: '10' },
    } as any;

    await getAllMunicipalities(request, reply);

    const expectedData = mockMunicipalities.map((m) => ({
      id: m.dataValues.id,
      name: m.dataValues.name,
      region: m.dataValues.region,
      geographicalBoundary: {
        minLatitude: m.dataValues.minLatitude,
        minLongitude: m.dataValues.minLongitude,
        maxLatitude: m.dataValues.maxLatitude,
        maxLongitude: m.dataValues.maxLongitude,
      },
    }));

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(reply.send).toHaveBeenCalledWith({
      data: expectedData,
      pagination: {
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    });
  });

  test('should return all municipalities without pagination when page and pageSize not provided', async () => {
    const mockMunicipalities = [
      {
        dataValues: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Test Municipality1',
          region: 'Test Region1',
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
      {
        dataValues: {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          name: 'Test Municipality2',
          region: 'Test Region2',
          minLatitude: 11,
          minLongitude: 21,
          maxLatitude: 31,
          maxLongitude: 41,
        },
      },
    ];

    vi.mocked(listMunicipalities).mockResolvedValue(mockMunicipalities);
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
      roles: ['Admin'],
    });

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    const request = {
      ...createMockRequest(),
      query: {},
    } as any;

    await getAllMunicipalities(request, reply);

    const expectedData = mockMunicipalities.map((m) => ({
      id: m.dataValues.id,
      name: m.dataValues.name,
      region: m.dataValues.region,
      geographicalBoundary: {
        minLatitude: m.dataValues.minLatitude,
        minLongitude: m.dataValues.minLongitude,
        maxLatitude: m.dataValues.maxLatitude,
        maxLongitude: m.dataValues.maxLongitude,
      },
    }));

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(reply.send).toHaveBeenCalledWith(expectedData);
  });

  test('should return status 500 on service error when fetching municipalities', async () => {
    vi.mocked(listMunicipalities).mockRejectedValue(new Error('DB failure'));

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getAllMunicipalities(
      { ...createMockRequest(), query: {} } as any,
      reply
    );

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipalities',
    });
  });

  test('should return status 400 if service findAll has invalid filters format', async () => {
    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    const mockRequest = {
      ...createMockRequest(),
      query: {
        filters: 'not-a-json',
      },
    };

    await getAllMunicipalities(mockRequest as any, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error Listing municipalities',
      details: 'Invalid filters format',
    });
  });

  test('should return municipality with status 200 if found', async () => {
    const mockMunicipality = {
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    const request: FastifyRequest<{ Params: MunicipalityParams }> = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      roles: ['Admin'],
    });

    vi.mocked(findMunicipalityById).mockResolvedValue(mockMunicipality);

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(reply.send).toHaveBeenCalledWith({
      id: mockMunicipality.dataValues.id,
      name: mockMunicipality.dataValues.name,
      region: mockMunicipality.dataValues.region,
      geographicalBoundary: {
        minLatitude: mockMunicipality.dataValues.minLatitude,
        minLongitude: mockMunicipality.dataValues.minLongitude,
        maxLatitude: mockMunicipality.dataValues.maxLatitude,
        maxLongitude: mockMunicipality.dataValues.maxLongitude,
      },
    });
  });

  test('should return 400 if no id param', async () => {
    const request = {
      ...createMockRequest(),
      params: {},
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality',
      details: 'ID is required',
    });
  });

  test('should return 400 if municipality not found', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    vi.mocked(findMunicipalityById).mockRejectedValue(new Error('Municipality not found'));

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality',
      details: 'The requested resource was not found',
    });
  });

  test('should return 500 on service error when fetching municipality by ID', async () => {
    const request: FastifyRequest<{ Params: MunicipalityParams }> = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    vi.mocked(findMunicipalityById).mockRejectedValue(new Error('DB error'));

    await getMunicipalityById(request as any, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality',
    });
  });

  test('should return status 204 if delete the municipality', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    vi.mocked(getAssetByDataId).mockResolvedValue({
      dataValues: {
        id: 'asset-id-123',
        lineage: [],
      },
    });
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(deleteMunicipality).mockResolvedValue(true);

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT);
  });

  test('should return 400 if service deleteMunicipalityById not have id param', async () => {
    const request = {
      ...createMockRequest(),
      params: {},
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    vi.mocked(deleteMunicipality).mockResolvedValue(false);

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error deleting municipality',
      details: 'ID is required',
    });
  });

  test('should return 400 if service deleteMunicipalityById not found municipality', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(deleteMunicipality).mockRejectedValue(new Error('municipality not found'));

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error deleting municipality',
      details: 'The requested resource was not found',
    });
  });

  test('should return 500 on service error when deleting municipality', async () => {
    const request: FastifyRequest<{ Params: MunicipalityParams }> = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(deleteMunicipality).mockRejectedValue(new Error('DB error'));

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error deleting municipality',
    });
  });
  test('should return the municipality updated', async () => {
    const request: FastifyRequest<{
      Body: MunicipalityBody;
      Params: MunicipalityParams;
    }> = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      body: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(updateMunicipality).mockResolvedValue({
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    });

    vi.mocked(getAssetByDataId).mockResolvedValue({
      dataValues: {
        id: 'asset-id-123',
        lineage: [],
      },
    });
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(reply.send).toHaveBeenCalledWith({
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
  });

  test('should return status 400 if service updateMunicipalityById not have id param', async () => {
    const request = {
      ...createMockRequest(),
      params: {},
      body: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error updating municipality',
      details: 'ID is required',
    });
  });

  test('should return 400 if body is invalid in updateMunicipalityById', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      body: {
        name: 'Test',
        region: 'Test Region',
        geographicalBoundary: {
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error updating municipality',
      details: 'Invalid request body',
    });
  });

  test('should return 500 when municipality is not found in updateMunicipalityById', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      body: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(updateMunicipality).mockResolvedValue(null);
    vi.mocked(getAssetByDataId).mockResolvedValue({
      dataValues: {
        id: 'asset-id-123',
        lineage: [],
      },
    });
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error updating municipality',
    });
  });

  test('should return 500 when update operation fails in updateMunicipalityById', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      body: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(updateMunicipality).mockResolvedValue(null);
    vi.mocked(getAssetByDataId).mockResolvedValue({
      dataValues: {
        id: 'asset-id-123',
        lineage: [],
      },
    });
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error updating municipality',
    });
  });

  test('should return 500 on service error when updating municipality', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      body: {
        name: 'Test Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(updateMunicipality).mockRejectedValue(new Error('DB error'));

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error updating municipality',
    });
  });

  test('should return status 409 when municipality name already exists on update', async () => {
    const request = {
      ...createMockRequest(),
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      body: {
        name: 'Existing Municipality',
        region: 'Test Region',
        geographicalBoundary: {
          minLatitude: 10,
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });

    vi.mocked(updateMunicipality).mockRejectedValue(
      new Error('Municipality name already exists')
    );

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error updating municipality',
      details: 'A municipality with this name already exists',
    });
  });
});

describe('getMunicipalityByName', () => {
  let mockRequest: FastifyRequest<{ Params: { name: string } }>;
  let mockReply: FastifyReply;

  beforeEach(() => {
    vi.resetAllMocks();

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    mockRequest = {
      ...createMockRequest(),
      params: { name: '' },
    } as any;
  });

  test('should return municipality with status 200 if found', async () => {
    const mockMunicipality = {
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
    };

    mockRequest.params.name = 'Test Municipality';
    vi.mocked(findMunicipalityByNameService).mockResolvedValue(
      mockMunicipality
    );

    await getMunicipalityByName(mockRequest, mockReply);

    expect(findMunicipalityByNameService).toHaveBeenCalledWith(
      'Test Municipality'
    );
    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(mockReply.send).toHaveBeenCalledWith([mockMunicipality]);
  });

  test('should return empty array with status 200 if municipality not found', async () => {
    mockRequest.params.name = 'Nonexistent Municipality';
    vi.mocked(findMunicipalityByNameService).mockResolvedValue(null);

    await getMunicipalityByName(mockRequest, mockReply);

    expect(findMunicipalityByNameService).toHaveBeenCalledWith(
      'Nonexistent Municipality'
    );
    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(mockReply.send).toHaveBeenCalledWith([]);
  });

  test('should return status 400 if name is not provided', async () => {
    mockRequest.params.name = '';

    await getMunicipalityByName(mockRequest, mockReply);

    expect(findMunicipalityByNameService).not.toHaveBeenCalled();
    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality by name',
      details: 'Name is required',
    });
  });

  test('should return status 500 if service throws error', async () => {
    mockRequest.params.name = 'Test Municipality';
    vi.mocked(findMunicipalityByNameService).mockRejectedValue(
      new Error('DB error')
    );

    await getMunicipalityByName(mockRequest, mockReply);

    expect(findMunicipalityByNameService).toHaveBeenCalledWith(
      'Test Municipality'
    );
    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality by name',
    });
  });
});

describe('checkMunicipalityDependencies', () => {
  let mockReply: any;

  beforeEach(() => {
    vi.resetAllMocks();
    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;
  });

  test('should return hasDependencies=true with dependencies list when municipality has dependencies', async () => {
    const municipalityId = '123e4567-e89b-12d3-a456-426614174000';
    const mockDependencies = {
      Municipality: {
        id: municipalityId,
        name: 'Test Municipality',
        created_at: new Date(),
        updated_at: new Date(),
        actions: 'disassociate',
        Maps: [
          {
            id: 'map-1',
            name: 'Map 1',
            style_url: 'http://example.com',
            created_at: new Date(),
            updated_at: new Date(),
            actions: 'disassociate',
          },
        ],
      },
    };

    vi.mocked(checkMunicipalityDependenciesService).mockResolvedValue(
      mockDependencies as any
    );

    const mockRequest: FastifyRequest<{
      Params: { id: string };
    }> = {
      ...createMockRequest(),
      params: { id: municipalityId },
    } as any;

    await checkMunicipalityDependencies(mockRequest, mockReply);

    expect(checkMunicipalityDependenciesService).toHaveBeenCalledWith(
      municipalityId
    );
    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(mockReply.send).toHaveBeenCalledWith({
      hasDependencies: true,
      dependencies: mockDependencies,
    });
  });

  test('should return hasDependencies=false with null dependencies when municipality has no dependencies', async () => {
    const municipalityId = '123e4567-e89b-12d3-a456-426614174000';

    vi.mocked(checkMunicipalityDependenciesService).mockResolvedValue({
      Municipality: {
        id: municipalityId,
        name: 'Test Municipality',
        created_at: new Date(),
        updated_at: new Date(),
        actions: 'remove',
        Maps: [],
      },
    } as any);

    const mockRequest: FastifyRequest<{
      Params: { id: string };
    }> = {
      ...createMockRequest(),
      params: { id: municipalityId },
    } as any;

    await checkMunicipalityDependencies(mockRequest, mockReply);

    expect(checkMunicipalityDependenciesService).toHaveBeenCalledWith(
      municipalityId
    );
    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(mockReply.send).toHaveBeenCalledWith({
      hasDependencies: false,
      dependencies: null,
    });
  });

  test('should return 400 error when id is not provided', async () => {
    const mockRequest: FastifyRequest<{
      Params: { id: string };
    }> = {
      ...createMockRequest(),
      params: {} as any,
    } as any;

    await checkMunicipalityDependencies(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error checking municipality dependencies',
      details: 'ID is required',
    });
    expect(checkMunicipalityDependenciesService).not.toHaveBeenCalled();
  });

  test('should return 400 error when municipality is not found', async () => {
    const municipalityId = '123e4567-e89b-12d3-a456-426614174000';

    vi.mocked(checkMunicipalityDependenciesService).mockRejectedValue(
      new Error('Municipality not found')
    );

    const mockRequest: FastifyRequest<{
      Params: { id: string };
    }> = {
      ...createMockRequest(),
      params: { id: municipalityId },
    } as any;

    await checkMunicipalityDependencies(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error checking municipality dependencies',
      details: 'The requested resource was not found',
    });
  });

  test('should return 500 error when service throws unexpected error', async () => {
    const municipalityId = '123e4567-e89b-12d3-a456-426614174000';

    vi.mocked(checkMunicipalityDependenciesService).mockRejectedValue(
      new Error('Unexpected error')
    );

    const mockRequest: FastifyRequest<{
      Params: { id: string };
    }> = {
      ...createMockRequest(),
      params: { id: municipalityId },
    } as any;

    await checkMunicipalityDependencies(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error checking municipality dependencies',
    });
  });
});

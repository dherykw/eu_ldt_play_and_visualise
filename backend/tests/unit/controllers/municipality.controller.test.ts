import { FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { updateAsset } from '../../../src/controllers/asset.controller';
import {
  insertMunicipalityBBDD,
  listMunicipalities,
  findMunicipalityById,
  findMunicipalityByNameService,
  deleteMunicipality,
  updateMunicipality,
} from '../../../src/services/municipality.service';
import {
  deleteMunicipalityById,
  getAllMunicipalities,
  getMunicipalityById,
  getMunicipalityByName,
  insertMunicipality,
  updateMunicipalityById,
} from '../../../src/controllers/municipality.controller';
import {
  MunicipalityBody,
  MunicipalityParams,
} from '../../../src/types/municipality.types';
import { Municipality } from '../../../src/models/municipality.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import { getAssetByDataId } from '../../../src/services/asset.service';

import { FAKE_TOKEN } from '../../constants';

const fakeToken = FAKE_TOKEN;

vi.mock('../../../src/services/municipality.service', () => ({
  insertMunicipalityBBDD: vi.fn(),
  listMunicipalities: vi.fn(),
  findMunicipalityById: vi.fn(),
  deleteMunicipality: vi.fn(),
  updateMunicipality: vi.fn(),
  findMunicipalityByNameService: vi.fn(),
}));

vi.mock('../../../src/services/asset.service', () => ({
  getAssetByDataId: vi.fn(),
}));

vi.mock('../../../src/controllers/asset.controller', () => ({
  createAsset: vi.fn(),
  updateAsset: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/models/municipality.model', () => ({
  Municipality: {
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

const mockTransaction = {
  commit: vi.fn(),
  rollback: vi.fn(),
};

const mockAsset = {
  id: '550e8400-e29b-41d4-a716-446655440050',
  name: 'AssetTest',
  type: 'Municipality',
  owner: '550e8400-e29b-41d4-a716-446655440080',
  created_at: '2025-06-17T10:00:00Z',
  last_modified: '2025-06-17T11:00:00Z',
  deleted: false,
  lineage: [],
  changes: [],
};

beforeEach(() => {
  vi.resetAllMocks();

  vi.mocked(Municipality.sequelize!.transaction).mockResolvedValue(
    mockTransaction
  );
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
      dataSources: ['Source1', 'Source2'],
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
        DataSources: [{ id: 'Source1' }, { id: 'Source2' }],
      },
    };

    const mockRequest: FastifyRequest<{ Body: MunicipalityBody }> = {
      body: requestBody,
      cookies: {
        access_token: fakeToken,
      },
    } as any;

    vi.mocked(getAssetByDataId).mockResolvedValue({
      dataValues: {
        id: 'asset-id-123',
      },
    });
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateAsset).mockResolvedValue(undefined);

    (insertMunicipalityBBDD as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockMunicipality
    );

    await insertMunicipality(mockRequest, reply);

    expect(reply.status).toHaveBeenCalledWith(201);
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
      dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
    });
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

    await insertMunicipality({ body: invalidRequestBody } as any, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Mandatory information is missing',
    });
  });

  test('should return status 500 if service insertMunicipality throws error', async () => {
    const requestBody: MunicipalityBody = {
      name: 'Test Municipality',
      region: 'Test Region',
      geographicalBoundary: {
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
      },
      dataSources: ['Source1', 'Source2'],
    };

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (insertMunicipalityBBDD as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('DB error')
    );

    await insertMunicipality({ body: requestBody } as any, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error creating municipality',
      details: 'DB error',
    });
  });

  test('should return all municipalities with status 200', async () => {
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
          DataSources: ['Source1'],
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
          DataSources: ['Source2', 'Source3'],
        },
      },
    ];

    (listMunicipalities as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockMunicipalities
    );

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getAllMunicipalities({ query: {} } as any, reply);

    const result = mockMunicipalities.map((m) => ({
      id: m.dataValues.id,
      name: m.dataValues.name,
      region: m.dataValues.region,
      geographicalBoundary: {
        minLatitude: m.dataValues.minLatitude,
        minLongitude: m.dataValues.minLongitude,
        maxLatitude: m.dataValues.maxLatitude,
        maxLongitude: m.dataValues.maxLongitude,
      },
      dataSources: m.dataValues.DataSources,
    }));

    expect(reply.status).toHaveBeenCalledWith(200);
    expect(reply.send).toHaveBeenCalledWith(result);
  });

  test('should return status 500 if service findAll throws error', async () => {
    (listMunicipalities as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('DB failure')
    );

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getAllMunicipalities({ query: {} } as any, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipalities',
      details: 'DB failure',
    });
  });

  test('should return status 400 if service findAll has invalid filters format', async () => {
    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    const mockRequest = {
      query: {
        filters: 'not-a-json',
      },
    };

    await getAllMunicipalities(mockRequest as any, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Invalid filters format',
      details: expect.stringContaining("Unexpected token 'o'"),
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
        DataSources: ['Source1', 'Source2'],
      },
    };

    const request: MunicipalityParams = {
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (findMunicipalityById as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockMunicipality
    );

    await getMunicipalityById(request as any, reply);

    expect(reply.status).toHaveBeenCalledWith(200);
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
      dataSources: mockMunicipality.dataValues.DataSources,
    });
  });

  test('should return 400 if no id param', async () => {
    const request = {
      params: {},
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({ error: 'ID is required' });
  });

  test('should return 404 if municipality not found', async () => {
    const request = {
      params: { id: 'notfound' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (findMunicipalityById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

    await getMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(404);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Municipality not found',
    });
  });

  test('should return 500 if service findById throws error', async () => {
    const request: MunicipalityParams = {
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (findMunicipalityById as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('DB error')
    );

    await getMunicipalityById(request as any, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality',
      details: 'DB error',
    });
  });

  test('should return status 204 if delete the municipality', async () => {
    const mockMunicipality = {
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
      },
    };

    const request = {
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      cookies: {
        access_token: fakeToken,
      },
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
    vi.mocked(updateAsset).mockResolvedValue(undefined);

    (deleteMunicipality as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockMunicipality
    );

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(204);
  });

  test('should return 400 if service deleteMunicipalityById not have id param', async () => {
    const request = {
      params: {},
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (deleteMunicipality as ReturnType<typeof vi.fn>).mockResolvedValue(false);

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'ID is required',
    });
  });

  test('should return 404 if service deleteMunicipalityById not found municipality', async () => {
    const request = {
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      cookies: {
        access_token: fakeToken,
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(404);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Municipality not found',
    });
  });

  test('should return 404 if asset not found', async () => {
    const mockMunicipality = {
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
      },
    };

    vi.mocked(getAssetByDataId).mockResolvedValue(null);

    (deleteMunicipality as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockMunicipality
    );

    const request = {
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      cookies: {
        access_token: fakeToken,
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await deleteMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(404);
    expect(reply.send).toHaveBeenCalledWith({ error: 'Asset not found' });
  });

  test('should return 500 if service deleteMunicipalityById throws error', async () => {
    const request: MunicipalityParams = {
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    (deleteMunicipality as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('DB error')
    );

    await deleteMunicipalityById(request as any, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error deleting municipality',
      details: 'DB error',
    });
  });

  test('should return the municipality updated', async () => {
    const request: FastifyRequest<{
      Body: MunicipalityBody;
      Params: MunicipalityParams;
    }> = {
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
        dataSources: ['Source1', 'Source2'],
      },
      cookies: {
        access_token: fakeToken,
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (updateMunicipality as ReturnType<typeof vi.fn>).mockResolvedValue({
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        DataSources: [{ id: 'Source1' }, { id: 'Source2' }],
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
    vi.mocked(updateAsset).mockResolvedValue(undefined);

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(200);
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
      dataSources: [{ id: 'Source1' }, { id: 'Source2' }],
    });
  });

  test('should return status 400 if service updateMunicipalityById not have id param', async () => {
    const request = {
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
        dataSources: ['Source1', 'Source2'],
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({ error: 'ID is required' });
  });

  test('should return 400 if body is invalid in updateMunicipalityById', async () => {
    const request = {
      params: { id: '550e8400-e29b-41d4-a716-446655440000' },
      body: {
        name: 'Test',
        region: 'Test Region',
        geographicalBoundary: {
          minLongitude: 20,
          maxLatitude: 30,
          maxLongitude: 40,
        },
        dataSources: ['Source1', 'Source2'],
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Mandatory information is missing',
    });
  });

  test('should return 404 if municipality not found in updateMunicipalityById', async () => {
    const request = {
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
        dataSources: ['Source1', 'Source2'],
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (updateMunicipality as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    vi.mocked(getAssetByDataId).mockResolvedValue(mockAsset);
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateAsset).mockResolvedValue(undefined);

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(404);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Municipality not found',
    });
  });

  test('should return 404 if asset not found in updateMunicipalityById', async () => {
    const request: FastifyRequest<{
      Body: MunicipalityBody;
      Params: MunicipalityParams;
    }> = {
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
        dataSources: ['Source1', 'Source2'],
      },
      cookies: {
        access_token: fakeToken,
      },
    } as any;

    (updateMunicipality as ReturnType<typeof vi.fn>).mockResolvedValue({
      dataValues: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Municipality',
        region: 'Test Region',
        minLatitude: 10,
        minLongitude: 20,
        maxLatitude: 30,
        maxLongitude: 40,
        DataSources: [{ id: 'Source1' }, { id: 'Source2' }],
      },
    });

    vi.mocked(getAssetByDataId).mockResolvedValue(null);

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as any;

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(404);
    expect(reply.send).toHaveBeenCalledWith({ error: 'Asset not found' });
  });

  test('should return 500 on service error in updateMunicipalityById', async () => {
    const request = {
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
        dataSources: ['Source1', 'Source2'],
      },
    } as any;

    const reply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    (updateMunicipality as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('DB error')
    );

    await updateMunicipalityById(request, reply);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      error: 'Error updating municipality',
      details: 'DB error',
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
      params: { name: '' },
    } as FastifyRequest<{ Params: { name: string } }>;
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
        DataSources: ['Source1', 'Source2'],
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
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith([mockMunicipality]);
  });

  test('should return empty array with status 200 if municipality not found', async () => {
    mockRequest.params.name = 'Nonexistent Municipality';
    vi.mocked(findMunicipalityByNameService).mockResolvedValue(null);

    await getMunicipalityByName(mockRequest, mockReply);

    expect(findMunicipalityByNameService).toHaveBeenCalledWith(
      'Nonexistent Municipality'
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith([]);
  });

  test('should return status 400 if name is not provided', async () => {
    mockRequest.params.name = '';

    await getMunicipalityByName(mockRequest, mockReply);

    expect(findMunicipalityByNameService).not.toHaveBeenCalled();
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Name is required',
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
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error fetching municipality by name',
      details: 'DB error',
    });
  });
});

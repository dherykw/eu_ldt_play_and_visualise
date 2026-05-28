// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  checkDataLayerDependencies,
  deleteDataLayer,
  getDataLayerById,
  getDataLayerByName,
  listDataLayers,
} from '../../../src/controllers/dataLayer.controller';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  checkDataLayerDependenciesService,
  deleteDataLayerService,
  getDataLayerByIdService,
  getDataLayerByNameService,
  listDataLayersService,
} from '../../../src/services/dataLayer.service';
import { DataLayerParams } from '../../../src/types/dataLayer.types';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { FAKE_TOKEN } from '../../constants';

const fakeToken = FAKE_TOKEN;

const VALID_DATA_LAYER_ID = '123e4567-e89b-12d3-a456-426614174000';
const ERROR_MESSAGE_CHECK_DEPENDENCIES = 'Error checking data layer dependencies';

const createMockRequest = (overrides: any = {}): any => ({
  raw: {
    context: {},
  },
  ...overrides,
});

vi.mock('../../../src/services/dataLayer.service', () => ({
  checkDataLayerDependenciesService: vi.fn(),
  deleteDataLayerService: vi.fn(),
  getDataLayerByIdService: vi.fn(),
  getDataLayerByNameService: vi.fn(),
  listDataLayersService: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    sequelize: {
      transaction: vi.fn(),
    },
    getAttributes: vi.fn(() => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      description: { type: { constructor: { name: 'TEXT' } } },
      createdAt: { type: { constructor: { name: 'DATE' } } },
      updatedAt: { type: { constructor: { name: 'DATE' } } },
    })),
  },
}));

vi.mock('../../../src/utils/sanitizeResponse', () => ({
  sanitizeResponse: vi.fn((data) => data),
}));

const mockTransaction: Transaction = {
  commit: vi.fn(),
  rollback: vi.fn(),
} as unknown as Transaction;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked((DataLayer.sequelize as any).transaction).mockResolvedValue(
    mockTransaction
  );
});

describe('getDataLayerById', () => {
  test('should return status 200 and the data layer on success', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockDataLayer = { id: dataLayerId, name: 'Test Layer' };
    vi.mocked(getDataLayerByIdService).mockResolvedValue(mockDataLayer as any);

    await getDataLayerById(mockRequest, mockReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith(dataLayerId);
    expect(sanitizeResponse).toHaveBeenCalledWith(mockDataLayer);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockDataLayer);
  });

  test('should return status 400 if dataLayerId is invalid', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: {},
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await getDataLayerById(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error fetching data layer',
      details: 'Data layer not found',
    });
    expect(getDataLayerByIdService).not.toHaveBeenCalled();
  });

  test('should return status 400 if data layer not found', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId: VALID_DATA_LAYER_ID },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByIdService).mockRejectedValue(new Error('DataLayer not found for the provided dataLayerId'));

    await getDataLayerById(mockRequest, mockReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith(VALID_DATA_LAYER_ID);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by ID',
      details: 'The requested resource was not found',
    });
  });

  test('should return status 500 if getDataLayerByIdService fails', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId: VALID_DATA_LAYER_ID },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByIdService).mockRejectedValue(new Error('DB error'));

    await getDataLayerById(mockRequest, mockReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith(VALID_DATA_LAYER_ID);
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by ID',
    });
  });
});

describe('listDataLayers', () => {
  test('should return status 200 and a list of data layers with no filters', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: {},
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    const mockDataLayers = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];
    vi.mocked(listDataLayersService).mockResolvedValue(mockDataLayers as any);

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith(
      [],
      undefined,
      undefined,
      false
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockDataLayers);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockDataLayers);
  });

  test('should return status 200 and a list of data layers with valid filters', async () => {
    const filters = [{ field: 'name', op: 'eq', value: 'Layer 1' }];
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: { filters: JSON.stringify(filters) },
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    const mockDataLayers = [{ id: '1', name: 'Layer 1' }];
    vi.mocked(listDataLayersService).mockResolvedValue(mockDataLayers as any);

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith(
      filters,
      undefined,
      undefined,
      false
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockDataLayers);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockDataLayers);
  });

  test('should return status 400 if filters format is invalid', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: { filters: 'invalid-json' },
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    await listDataLayers(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: 'Invalid filters format',
    });
    expect(listDataLayersService).not.toHaveBeenCalled();
  });

  test('should return status 500 if listDataLayersService fails', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: {},
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    vi.mocked(listDataLayersService).mockRejectedValue(new Error('DB error'));

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith(
      [],
      undefined,
      undefined,
      false
    );
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error listing data layers',
    });
  });

  test('should return 401 if userInfo.sub is missing', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: {},
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: undefined },
    } as any);

    await listDataLayers(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(401);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: 'UserId is required',
    });
  });

  test('should return paginated response when page and pageSize are provided', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: { page: '1', pageSize: '10' },
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    const mockPaginatedResult = {
      dataLayers: [{ id: '1', name: 'Layer 1', plotsCount: 2 }],
      total: 1,
      page: 1,
      pageSize: 10,
    };
    vi.mocked(listDataLayersService).mockResolvedValue(
      mockPaginatedResult as any
    );

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith([], 1, 10, false);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith({
      data: mockPaginatedResult.dataLayers,
      pagination: {
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    });
  });

  test('should clamp page to minimum 1 when page=0 is provided', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: { page: '0', pageSize: '10' },
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listDataLayersService).mockResolvedValue([] as any);

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith([], 1, 10, false);
  });

  test('should clamp pageSize to maximum 50 when pageSize=100 is provided', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: { page: '1', pageSize: '100' },
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listDataLayersService).mockResolvedValue([] as any);

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith([], 1, 50, false);
  });

  test('should return paginated response with correct totalPages when multiple pages exist', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: { page: '2', pageSize: '10' },
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    const mockPaginatedResult = {
      dataLayers: [{ id: '11', name: 'Layer 11', plotsCount: 0 }],
      total: 35,
      page: 2,
      pageSize: 10,
    };
    vi.mocked(listDataLayersService).mockResolvedValue(
      mockPaginatedResult as any
    );

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith([], 2, 10, false);
    expect(mockReply.send).toHaveBeenCalledWith({
      data: mockPaginatedResult.dataLayers,
      pagination: {
        total: 35,
        page: 2,
        pageSize: 10,
        totalPages: 4,
      },
    });
  });

  test('should list data layers with select=true and return 200', async () => {
    const mockRequest: FastifyRequest<any> = createMockRequest({
      query: { select: 'true' },
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    const mockDataLayers = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];
    vi.mocked(listDataLayersService).mockResolvedValue(mockDataLayers as any);

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith(
      [],
      undefined,
      undefined,
      true
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockDataLayers);
  });
});

describe('deleteDataLayer', () => {
  let mockTransaction: any;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };
    vi.clearAllMocks();
    (DataLayer.sequelize as any) = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
    };
  });

  test('should return status 204 on successful deletion', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId },
        cookies: { access_token: fakeToken },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(true);

    await deleteDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(deleteDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(204);
    expect(mockReply.send).toHaveBeenCalled();
  });

  test('should return status 400 if deleteDataLayerService throws "DataLayer not found" error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId },
        cookies: { access_token: fakeToken },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(deleteDataLayerService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await deleteDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(deleteDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
      details: 'The requested resource was not found',
    });
  });

  test('should return status 400 if dataLayerId is missing', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: {},
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await deleteDataLayer(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting dataLayer',
      details: 'dataLayerId is required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(deleteDataLayerService).not.toHaveBeenCalled();
  });

  test('should return status 500 if authProvider.getUserInfo fails', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId },
        cookies: { access_token: fakeToken },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth error')
    );

    await deleteDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(deleteDataLayerService).not.toHaveBeenCalled();
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  test('should return status 500 if deleteDataLayerService fails', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId },
        cookies: { access_token: fakeToken },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(deleteDataLayerService).mockRejectedValue(new Error('DB error'));

    await deleteDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(deleteDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  test('should return status 500 if deleteDataLayerService throws a generic error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId },
        cookies: { access_token: fakeToken },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(deleteDataLayerService).mockRejectedValue(
      new Error('Some generic error')
    );

    await deleteDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(deleteDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  test('should return status 404 when data layer is not found for deletion', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId },
        cookies: { access_token: fakeToken },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(false);

    await deleteDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(deleteDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(404);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
      details: 'Data layer not found',
    });
  });
});

describe('getDataLayerByName', () => {
  test('should return status 200 and the data layer on success', async () => {
    const name = 'TestLayerName';
    const mockRequest: FastifyRequest<{ Params: { name: string } }> =
      createMockRequest({
        params: { name },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockDataLayer = { id: '123', name: 'TestLayerName' };
    vi.mocked(getDataLayerByNameService).mockResolvedValue(
      mockDataLayer as any
    );

    await getDataLayerByName(mockRequest, mockReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith(name);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith([
      { id: mockDataLayer.id, name: mockDataLayer.name },
    ]);
  });

  test('should return status 400 if name is missing', async () => {
    const mockRequest: FastifyRequest<{ Params: { name: string } }> =
      createMockRequest({
        params: {},
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await getDataLayerByName(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by name',
      details: 'Name is required',
    });
    expect(getDataLayerByNameService).not.toHaveBeenCalled();
  });

  test('should return status 200 and empty array if data layer not found', async () => {
    const name = 'NonExistentLayer';
    const mockRequest: FastifyRequest<{ Params: { name: string } }> =
      createMockRequest({
        params: { name },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByNameService).mockResolvedValue(null);

    await getDataLayerByName(mockRequest, mockReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith(name);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith([]);
  });

  test('should return status 500 if getDataLayerByNameService fails', async () => {
    const name = 'TestLayerName';
    const mockRequest: FastifyRequest<{ Params: { name: string } }> =
      createMockRequest({
        params: { name },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByNameService).mockRejectedValue(
      new Error('DB error')
    );

    await getDataLayerByName(mockRequest, mockReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith(name);
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by name',
    });
  });
});

describe('checkDataLayerDependencies', () => {
  test('should return status 200 with dependencies when data layer has maps and plots', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId: VALID_DATA_LAYER_ID },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockDependencies = {
      DataLayer: {
        Maps: [{ id: 'map-1', name: 'Map 1' }],
        Plots: [{ id: 'plot-1', name: 'Plot 1' }],
      },
    };

    vi.mocked(checkDataLayerDependenciesService).mockResolvedValue(
      mockDependencies as any
    );

    await checkDataLayerDependencies(mockRequest, mockReply);

    expect(checkDataLayerDependenciesService).toHaveBeenCalledWith(VALID_DATA_LAYER_ID);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith({
      hasDependencies: true,
      dependencies: mockDependencies,
    });
  });

  test('should return status 200 with no dependencies when data layer has no maps or plots', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId: VALID_DATA_LAYER_ID },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockDependencies = {
      DataLayer: {
        Maps: [],
        Plots: [],
      },
    };

    vi.mocked(checkDataLayerDependenciesService).mockResolvedValue(
      mockDependencies as any
    );

    await checkDataLayerDependencies(mockRequest, mockReply);

    expect(checkDataLayerDependenciesService).toHaveBeenCalledWith(VALID_DATA_LAYER_ID);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith({
      hasDependencies: false,
      dependencies: null,
    });
  });

  test('should return status 200 with no dependencies when service returns null', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId: VALID_DATA_LAYER_ID },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(checkDataLayerDependenciesService).mockResolvedValue(null);

    await checkDataLayerDependencies(mockRequest, mockReply);

    expect(checkDataLayerDependenciesService).toHaveBeenCalledWith(VALID_DATA_LAYER_ID);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith({
      hasDependencies: false,
      dependencies: null,
    });
  });

  test('should return status 400 if dataLayerId is missing', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: {},
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await checkDataLayerDependencies(mockRequest, mockReply);

    expect(checkDataLayerDependenciesService).not.toHaveBeenCalled();
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: ERROR_MESSAGE_CHECK_DEPENDENCIES,
      details: 'dataLayerId is required',
    });
  });

  test('should handle service errors gracefully', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId: VALID_DATA_LAYER_ID },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const error = new Error('Database error');
    vi.mocked(checkDataLayerDependenciesService).mockRejectedValue(error);

    await checkDataLayerDependencies(mockRequest, mockReply);

    expect(checkDataLayerDependenciesService).toHaveBeenCalledWith(VALID_DATA_LAYER_ID);
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: ERROR_MESSAGE_CHECK_DEPENDENCIES,
    });
  });

  test('should handle unknown errors gracefully', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> =
      createMockRequest({
        params: { dataLayerId: VALID_DATA_LAYER_ID },
      });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(checkDataLayerDependenciesService).mockRejectedValue(
      'Unknown error'
    );

    await checkDataLayerDependencies(mockRequest, mockReply);

    expect(checkDataLayerDependenciesService).toHaveBeenCalledWith(VALID_DATA_LAYER_ID);
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: ERROR_MESSAGE_CHECK_DEPENDENCIES,
    });
  });
});

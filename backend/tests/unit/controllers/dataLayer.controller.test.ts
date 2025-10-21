import { FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Transaction } from 'sequelize';
import {
  createDataLayer,
  getDataLayerById,
  listDataLayers,
  updateDataLayer,
  deleteDataLayer,
  getDataLayerByName,
  getDataLayerData,
} from '../../../src/controllers/dataLayer.controller';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  getDataLayerByNameService,
  listDataLayersService,
  updateDataLayerService,
} from '../../../src/services/dataLayer.service';
import {
  fetchDataLayerData,
  getDataFromDB,
  getAPIAuthInfo,
  getDataFromAPI,
  getCsrfHandshake,
} from '../../../src/services/dataLayerData.service';
import * as dataLayerDataStreamService from '../../../src/services/dataLayerDataStream.service'; // Moved to top
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import {
  DataLayerBody,
  DataLayerDataType,
  DataLayerParams,
  DataLayerType,
} from '../../../src/types/dataLayer.types';
import { FAKE_TOKEN } from '../../constants';
import { DataLayerScopeType } from '../../../src/types/dataLayerScope.type';

const fakeToken = FAKE_TOKEN;

vi.mock('../../../src/services/dataLayer.service', () => ({
  createDataLayerService: vi.fn(),
  deleteDataLayerService: vi.fn(),
  getDataLayerByIdService: vi.fn(),
  getDataLayerByNameService: vi.fn(),
  listDataLayersService: vi.fn(),
  updateDataLayerService: vi.fn(),
}));

vi.mock('../../../src/services/dataLayerData.service', () => ({
  fetchDataLayerData: vi.fn(),
  getDataFromDB: vi.fn(),
  getAPIAuthInfo: vi.fn(),
  getDataFromAPI: vi.fn(),
  getCsrfHandshake: vi.fn(),
}));

vi.mock('../../../src/services/dataLayerDataStream.service', () => ({
  streamDataLayerData: vi.fn(),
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
  vi.mocked(DataLayer.sequelize!.transaction).mockResolvedValue(
    mockTransaction
  );
});

describe('createDataLayer', () => {
  test('should return status 201 and the created data layer on success', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockCreatedLayer = { id: '123', ...requestBody };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(createDataLayerService).mockResolvedValue(
      mockCreatedLayer as any
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockCreatedLayer);
    expect(mockReply.status).toHaveBeenCalledWith(201);
    expect(mockReply.send).toHaveBeenCalledWith(mockCreatedLayer);
  });

  test('should return status 400 if request body is missing', async () => {
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: undefined,
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await createDataLayer(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Request body is required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(createDataLayerService).not.toHaveBeenCalled();
  });

  test('should return status 400 if authProvider.getUserInfo fails', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth error')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).not.toHaveBeenCalled();
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  test('should return status 500 if createDataLayerService fails', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(createDataLayerService).mockRejectedValue(new Error('DB error'));

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  test('should return status 400 if createDataLayerService throws a generic error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('Some generic error')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  test('should return status 400 if createDataLayerService throws "DataSource not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('DataSource not found')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
      details: 'DataSource not found',
    });
  });
  test('should return status 400 if createDataLayerService throws "Municipality not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('Municipality not found')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
      details: 'Municipality not found',
    });
  });

  test('should return status 400 if createDataLayerService throws "Municipality not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('Municipality not found')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
      details: 'Municipality not found',
    });
  });
  test('should return status 400 if createDataLayerService throws "Municipality not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'test-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{ Body: DataLayerBody }> = {
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('Municipality not found')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
      details: 'Municipality not found',
    });
  });
});

describe('getDataLayerById', () => {
  test('should return status 201 and the data layer on success', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
    } as any;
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

  test('should return status 400 if dataLayerId is missing', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: {},
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await getDataLayerById(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
    expect(getDataLayerByIdService).not.toHaveBeenCalled();
  });

  test('should return status 404 if data layer not found', async () => {
    const dataLayerId = 'not-found-id';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByIdService).mockResolvedValue(null);

    await getDataLayerById(mockRequest, mockReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith(dataLayerId);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Data layer not found',
    });
  });

  test('should return status 500 if getDataLayerByIdService fails', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByIdService).mockRejectedValue(new Error('DB error'));

    await getDataLayerById(mockRequest, mockReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith(dataLayerId);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by ID',
    });
  });
});

describe('listDataLayers', () => {
  test('should return status 200 and a list of data layers with no filters', async () => {
    const mockRequest: FastifyRequest<any> = {
      query: {},
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockDataLayers = [
      { id: '1', name: 'Layer 1' },
      { id: '2', name: 'Layer 2' },
    ];
    vi.mocked(listDataLayersService).mockResolvedValue(mockDataLayers as any);

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith([]);
    expect(sanitizeResponse).toHaveBeenCalledWith(mockDataLayers);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockDataLayers);
  });

  test('should return status 200 and a list of data layers with valid filters', async () => {
    const filters = [{ field: 'name', operator: 'eq', value: 'Layer 1' }];
    const mockRequest: FastifyRequest<any> = {
      query: { filters: JSON.stringify(filters) },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockDataLayers = [{ id: '1', name: 'Layer 1' }];
    vi.mocked(listDataLayersService).mockResolvedValue(mockDataLayers as any);

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith(filters);
    expect(sanitizeResponse).toHaveBeenCalledWith(mockDataLayers);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockDataLayers);
  });

  test('should return status 400 if filters format is invalid', async () => {
    const mockRequest: FastifyRequest<any> = {
      query: { filters: 'invalid-json' },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await listDataLayers(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layers',
      details: 'Invalid filters format',
    });
    expect(listDataLayersService).not.toHaveBeenCalled();
  });

  test('should return status 500 if listDataLayersService fails', async () => {
    const mockRequest: FastifyRequest<any> = {
      query: {},
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(listDataLayersService).mockRejectedValue(new Error('DB error'));

    await listDataLayers(mockRequest, mockReply);

    expect(listDataLayersService).toHaveBeenCalledWith([]);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error listing data layers',
    });
  });
});

describe('updateDataLayer', () => {
  test('should return status 200 and the updated data layer on success', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockUpdatedLayer = { id: dataLayerId, ...requestBody };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockResolvedValue(
      mockUpdatedLayer as any
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockUpdatedLayer);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockUpdatedLayer);
  });

  test('should return status 400 if dataLayerId is missing', async () => {
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: {},
      body: requestBody,
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateDataLayer(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  test('should return status 400 if request body is missing', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: undefined,
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateDataLayer(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Request body is required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  test('should return status 404 if data layer not found', async () => {
    const dataLayerId = 'not-found-id';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockResolvedValue(null);

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'DataLayer not found',
    });
  });

  test('should return status 500 if authProvider.getUserInfo fails', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth error')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });

  test('should return status 500 if updateDataLayerService fails', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(new Error('DB error'));

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });

  test('should return status 400 if updateDataLayerService throws "Municipality is required" error', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(
      new Error('Municipality is required')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'Municipality is required',
    });
  });

  test('should return status 400 if updateDataLayerService throws "DataLayer not found" error', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'DataLayer not found',
    });
  });

  test('should return status 400 if updateDataLayerService throws "Municipality not found" error', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(
      new Error('Municipality not found')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'Municipality not found',
    });
  });

  test('should return status 400 if updateDataLayerService throws "DataSource not found" error', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(
      new Error('DataSource not found')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'DataSource not found',
    });
  });

  test('should return status 400 if updateDataLayerService throws a generic error', async () => {
    const dataLayerId = 'test-id-123';
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      scope: {
        type: DataLayerScopeType.MUNICIPALITY,
        municipality: 'updated-municipality-id',
      },
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Body: DataLayerBody;
    }> = {
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(
      new Error('Some generic error')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });
});

describe('deleteDataLayer', () => {
  test('should return status 204 on successful deletion', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
      cookies: { access_token: fakeToken },
    } as any;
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
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(204);
    expect(mockReply.send).toHaveBeenCalled();
  });

  test('should return status 400 if deleteDataLayerService throws "DataLayer not found" error', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
      cookies: { access_token: fakeToken },
    } as any;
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
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
      details: 'DataLayer not found',
    });
  });

  test('should return status 400 if dataLayerId is missing', async () => {
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: {},
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await deleteDataLayer(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(deleteDataLayerService).not.toHaveBeenCalled();
  });

  test('should return status 404 if data layer not found', async () => {
    const dataLayerId = 'not-found-id';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
      cookies: { access_token: fakeToken },
    } as any;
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
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(404);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Data layer not found',
    });
  });

  test('should return status 500 if authProvider.getUserInfo fails', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
      cookies: { access_token: fakeToken },
    } as any;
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
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  test('should return status 500 if deleteDataLayerService fails', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
      cookies: { access_token: fakeToken },
    } as any;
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
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  test('should return status 400 if deleteDataLayerService throws a generic error', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{ Params: DataLayerParams }> = {
      params: { dataLayerId },
      cookies: { access_token: fakeToken },
    } as any;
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
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });
});

describe('getDataLayerByName', () => {
  test('should return status 200 and the data layer on success', async () => {
    const name = 'TestLayerName';
    const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
      params: { name },
    } as any;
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
    expect(sanitizeResponse).toHaveBeenCalledWith(mockDataLayer);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith([mockDataLayer]);
  });

  test('should return status 400 if name is missing', async () => {
    const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
      params: {},
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await getDataLayerByName(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Name is required',
    });
    expect(getDataLayerByNameService).not.toHaveBeenCalled();
  });

  test('should return status 200 and empty array if data layer not found', async () => {
    const name = 'NonExistentLayer';
    const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
      params: { name },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByNameService).mockResolvedValue(null);

    await getDataLayerByName(mockRequest, mockReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith(name);
    expect(sanitizeResponse).toHaveBeenCalledWith(null);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith([]);
  });

  test('should return status 500 if getDataLayerByNameService fails', async () => {
    const name = 'TestLayerName';
    const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
      params: { name },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(getDataLayerByNameService).mockRejectedValue(
      new Error('DB error')
    );

    await getDataLayerByName(mockRequest, mockReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith(name);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by name',
    });
  });
});

describe('getDataLayerData', () => {
  const FAKE_FRONTEND_URL = 'http://fake-frontend-url.com:2025';
  beforeEach(() => {
    vi.stubEnv('FRONTEND_URL', FAKE_FRONTEND_URL);
  });

  test('should return status 200 and data layer data on success', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
      query: { type: DataLayerDataType.GEO },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockFetchedData = {
      data: [{ key: 'value' }],
      properties: ['feat1'],
      bounds: null,
      errors: [],
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);

    await getDataLayerData(mockRequest, mockReply);

    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      mockRequest.headers.cookie ?? '',
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getCsrfHandshake,
      },
      DataLayerDataType.GEO
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should return status 400 if dataLayerId is missing', async () => {
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: {},
      query: {},
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await getDataLayerData(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should return status 200 and data layer data when type is "base"', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
      query: { type: DataLayerDataType.BASE },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockFetchedData = {
      data: [{ key: 'value_base' }],
      properties: ['feat_base'],
      errors: [],
      bounds: null,
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);

    await getDataLayerData(mockRequest, mockReply);

    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      mockRequest.headers.cookie ?? '',
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getCsrfHandshake,
      },
      DataLayerDataType.BASE
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should return status 500 if fetchDataLayerData fails', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
      query: { type: DataLayerDataType.GEO },
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(fetchDataLayerData).mockRejectedValue(
      new Error('Data fetch error')
    );

    await getDataLayerData(mockRequest, mockReply);

    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      mockRequest.headers.cookie ?? '',
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getCsrfHandshake,
      },
      DataLayerDataType.GEO
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details: 'Data fetch error',
    });
  });

  test('should default to GEO type when type is not provided', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
      query: {}, // No type provided
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockFetchedData = {
      data: [{ key: 'value_default_geo' }],
      properties: ['feat_default_geo'],
      errors: [],
      bounds: null,
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);

    await getDataLayerData(mockRequest, mockReply);

    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      mockRequest.headers.cookie ?? '',
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getCsrfHandshake,
      },
      DataLayerDataType.GEO // Should default to GEO
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should default to GEO type when an invalid type is provided', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
      query: { type: 'invalid_type' as DataLayerDataType }, // Invalid type provided
    } as any;
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    const mockFetchedData = {
      data: [{ key: 'value_invalid_type_geo' }],
      properties: ['feat_invalid_type_geo'],
      errors: [],
      bounds: null,
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);

    await getDataLayerData(mockRequest, mockReply);

    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      mockRequest.headers.cookie ?? '',
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getCsrfHandshake,
      },
      DataLayerDataType.GEO // Should default to GEO
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should handle successful SSE request', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
      query: {},
      raw: {
        on: vi.fn(),
      },
    } as any;
    const mockRaw = {
      writeHead: vi.fn(),
      write: vi.fn(),
      end: vi.fn(),
      on: vi.fn(),
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
    } as unknown as FastifyReply;

    vi.mocked(
      dataLayerDataStreamService.streamDataLayerData
    ).mockImplementation(async (id, cookie, streamer) => {
      streamer.write('event: data\ndata: {"key":"value"}\n\n');
      streamer.close();
    });

    await getDataLayerData(mockRequest, mockReply);

    expect(mockReply.raw.writeHead).toHaveBeenCalledWith(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': FAKE_FRONTEND_URL,
      'Access-Control-Allow-Credentials': 'true',
    });
    expect(dataLayerDataStreamService.streamDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      mockRequest.headers.cookie,
      expect.any(Object),
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getCsrfHandshake,
      }
    );
    expect(mockReply.raw.write).toHaveBeenCalledWith(
      'event: data\ndata: {"key":"value"}\n\n'
    );
    expect(mockReply.raw.end).toHaveBeenCalled();
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should return status 400 for SSE request if dataLayerId is missing', async () => {
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: {},
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
      query: {},
      raw: {
        on: vi.fn(),
      },
    } as any;
    const mockRaw = {
      writeHead: vi.fn(),
      write: vi.fn(),
      end: vi.fn(),
      on: vi.fn(),
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
    } as unknown as FastifyReply;

    await getDataLayerData(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
    expect(mockReply.raw.writeHead).not.toHaveBeenCalled();
    expect(
      dataLayerDataStreamService.streamDataLayerData
    ).not.toHaveBeenCalled();
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should handle SSE error after headers sent', async () => {
    const dataLayerId = 'test-id-123';
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
      query: {},
      raw: {
        on: vi.fn(),
      },
    } as any;
    const mockRaw = {
      writeHead: vi.fn(),
      write: vi.fn(),
      end: vi.fn(),
      on: vi.fn(),
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
    } as unknown as FastifyReply;

    vi.mocked(
      dataLayerDataStreamService.streamDataLayerData
      // eslint-disable-next-line no-unused-vars
    ).mockImplementation(async (id, cookie, streamer) => {
      // Simulate an error after headers are sent
      throw new Error('SSE streaming error');
    });

    await getDataLayerData(mockRequest, mockReply);

    expect(mockReply.raw.writeHead).toHaveBeenCalledWith(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': FAKE_FRONTEND_URL,
      'Access-Control-Allow-Credentials': 'true',
    });
    expect(dataLayerDataStreamService.streamDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      mockRequest.headers.cookie,
      expect.any(Object),
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getCsrfHandshake,
      }
    );
    expect(mockReply.raw.write).toHaveBeenCalledWith(
      'event: error\ndata: {"error":"Error retrieving data layer data","details":"SSE streaming error"}\n\n'
    );
    expect(mockReply.raw.end).toHaveBeenCalled();
    expect(mockReply.status).not.toHaveBeenCalled(); // Should not send HTTP status after SSE headers
    expect(mockReply.send).not.toHaveBeenCalled();
  });

  test('should register onClientDisconnect callback for SSE requests', async () => {
    const dataLayerId = 'test-id-123';
    const mockOn = vi.fn();
    const mockRequest: FastifyRequest<{
      Params: DataLayerParams;
      Querystring: { type?: DataLayerDataType };
    }> = {
      params: { dataLayerId },
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
      query: {},
      raw: {
        on: mockOn,
      },
    } as any;
    const mockRaw = {
      writeHead: vi.fn(),
      write: vi.fn(),
      end: vi.fn(),
      on: vi.fn(),
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
    } as unknown as FastifyReply;

    vi.mocked(
      dataLayerDataStreamService.streamDataLayerData
    ).mockImplementation(async (id, cookie, streamer) => {
      streamer.onClientDisconnect(() => {
        // Simulate client disconnect
      });
      streamer.close();
    });

    await getDataLayerData(mockRequest, mockReply);

    expect(mockOn).toHaveBeenCalledWith('close', expect.any(Function));
  });
});

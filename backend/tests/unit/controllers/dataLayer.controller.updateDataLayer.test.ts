// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply } from 'fastify';
import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { updateDataLayer } from '../../../src/controllers/dataLayer.controller';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import { updateDataLayerService } from '../../../src/services/dataLayer.service';
import {
  DataLayerBody,
  DataLayerType,
} from '../../../src/types/dataLayer.types';
import { serializeErrorForLogging } from '../../../src/utils/errorUtils';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { FAKE_TOKEN } from '../../constants';

const fakeToken = FAKE_TOKEN;
const VALID_DATA_LAYER_ID = '123e4567-e89b-12d3-a456-426614174000';

vi.mock('../../../src/services/dataLayer.service', () => ({
  updateDataLayerService: vi.fn(),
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

vi.mock('../../../src/utils/errorUtils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/utils/errorUtils')>();
  return {
    ...actual,
    serializeErrorForLogging: vi.fn(),
  };
});

const mockTransaction: Transaction = {
  commit: vi.fn(),
  rollback: vi.fn(),
} as unknown as Transaction;

const createMockRequest = (overrides: any = {}): any => ({
  raw: { context: {} },
  ...overrides,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(DataLayer.sequelize!.transaction).mockResolvedValue(
    mockTransaction
  );
  vi.mocked(serializeErrorForLogging).mockImplementation(() => {});
});

describe('updateDataLayer', () => {
  test('should return status 200 and the updated data layer on success', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: {},
      body: requestBody,
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateDataLayer(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'dataLayerId and request body are required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  test('should return status 400 if request body is missing', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: undefined,
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    await updateDataLayer(mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'dataLayerId and request body are required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  test('should return status 404 if data layer not found', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
      error: 'Error updating data layer',
      details: 'Data layer not found',
    });
  });

  test('should return status 500 if authProvider.getUserInfo fails', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth error')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });

  test('should return status 500 if updateDataLayerService fails', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });

  test('should return status 400 if updateDataLayerService throws "Municipality is required" error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
      details: 'A required field is missing',
    });
  });

  test('should return status 400 if updateDataLayerService throws "DataLayer not found" error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
      details: 'The requested resource was not found',
    });
  });

  test('should return status 400 if updateDataLayerService throws "Municipality not found" error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
      details: 'The requested resource was not found',
    });
  });

  test('should return status 400 if updateDataLayerService throws "DataSource not found" error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
      details: 'The requested resource was not found',
    });
  });

  test('should return status 409 if updateDataLayerService throws "Data layer name already exists" error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Duplicate DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    } as unknown as FastifyReply;

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'user-id-123' },
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(
      new Error('Data layer name already exists')
    );

    await updateDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(updateDataLayerService).toHaveBeenCalledWith(
      dataLayerId,
      requestBody,
      'user-id-123',
      mockTransaction
    );
    expect(mockReply.status).toHaveBeenCalledWith(409);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'A data layer with this name already exists',
    });
  });

  test('should return status 500 if updateDataLayerService throws a generic error', async () => {
    const dataLayerId = VALID_DATA_LAYER_ID;
    const requestBody: DataLayerBody = {
      name: 'Updated DataLayer',
      dataSource: 'updated-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      params: { dataLayerId },
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });
});

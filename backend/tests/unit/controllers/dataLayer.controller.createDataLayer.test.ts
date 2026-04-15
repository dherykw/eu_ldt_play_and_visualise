// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply } from 'fastify';
import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createDataLayer } from '../../../src/controllers/dataLayer.controller';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import { createDataLayerService } from '../../../src/services/dataLayer.service';
import {
  DataLayerBody,
  DataLayerType,
} from '../../../src/types/dataLayer.types';
import { serializeErrorForLogging } from '../../../src/utils/errorUtils';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { FAKE_TOKEN } from '../../constants';

const fakeToken = FAKE_TOKEN;

vi.mock('../../../src/services/dataLayer.service', () => ({
  createDataLayerService: vi.fn(),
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

describe('createDataLayer', () => {
  test('should return status 201 and the created data layer on success', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
      body: requestBody,
      cookies: { access_token: fakeToken },
    });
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
    const mockRequest = createMockRequest({
      body: undefined,
    });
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

  test('should return status 500 if authProvider.getUserInfo fails', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).not.toHaveBeenCalled();
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  test('should return status 500 if createDataLayerService fails', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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
    vi.mocked(createDataLayerService).mockRejectedValue(new Error('DB error'));

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  test('should return status 500 if createDataLayerService throws a generic error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('Some generic error')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(500);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  test('should return status 400 if createDataLayerService throws "DataSource not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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
      details: 'The requested resource was not found',
    });
  });
  test('should return status 400 if createDataLayerService throws "Municipality not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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
      details: 'The requested resource was not found',
    });
  });

  test('should return status 400 if createDataLayerService throws "Municipality not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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
      details: 'The requested resource was not found',
    });
  });
  test('should return status 400 if createDataLayerService throws "Municipality not found" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Test DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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
      details: 'The requested resource was not found',
    });
  });

  test('should return status 409 if createDataLayerService throws "Data layer name already exists" error', async () => {
    const requestBody: DataLayerBody = {
      name: 'Duplicate DataLayer',
      dataSource: 'test-data-source',
      type: DataLayerType.BASE,
      configuration: {},
    };
    const mockRequest = createMockRequest({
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
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('Data layer name already exists')
    );

    await createDataLayer(mockRequest, mockReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(fakeToken);
    expect(createDataLayerService).toHaveBeenCalledWith(
      requestBody,
      'user-id-123'
    );
    expect(mockReply.status).toHaveBeenCalledWith(409);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error creating data layer',
      details: 'A data layer with this name already exists',
    });
  });
});

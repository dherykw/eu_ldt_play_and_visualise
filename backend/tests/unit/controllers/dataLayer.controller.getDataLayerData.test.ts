// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getDataLayerData } from '../../../src/controllers/dataLayer.controller';
import { getDataLayerByIdService, getMapsUsingDataLayer } from '../../../src/services/dataLayer.service';
import {
  fetchDataLayerData,
  getDataFromAPI,
  getDataFromDB,
} from '../../../src/services/dataLayerData.service';
import * as dataLayerDataStreamService from '../../../src/services/dataLayerDataStream.service';
import {
  DataLayerDataType,
  DataLayerParams,
} from '../../../src/types/dataLayer.types';
import { getAPIAuthInfo } from '../../../src/utils/dataLayerData/getAPIAuthInfo';
import { getUCSToken } from '../../../src/utils/dataLayerData/getUCSToken';
import { Map as MapModel } from '../../../src/models/map.model.js';
import { authProvider } from '../../../src/providers/provider-resolver';
import { Roles } from '../../../src/types/roles.enum';
import { MapScope } from '../../../src/types/map.types.js';

vi.mock('../../../src/services/dataLayerData.service', () => ({
  fetchDataLayerData: vi.fn(),
  getDataFromDB: vi.fn(),
  getDataFromAPI: vi.fn(),
}));
vi.mock('../../../src/services/dataLayer.service', () => ({
  getDataLayerByIdService: vi.fn(),
  getMapsUsingDataLayer: vi.fn(),
}));
vi.mock('../../../src/services/dataLayerDataStream.service', () => ({
  streamDataLayerData: vi.fn(),
}));
vi.mock('../../../src/models/map.model.js', () => ({
  Map: {
    findAll: vi.fn(),
  },
}));
vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));
function createMockFastifyRequest({
  params = {},
  headers = {},
  query = {},
  raw = undefined,
  cookies = {},
}: Partial<{
  params: any;
  headers: any;
  query: any;
  raw: any;
  cookies: any;
}>): FastifyRequest<{
  Params: DataLayerParams;
  Querystring: { type?: DataLayerDataType };
}> {
  return {
    params,
    headers,
    query,
    cookies,
    raw: raw ?? { context: {} },
    socket: raw?.socket,
  } as unknown as FastifyRequest<{
    Params: DataLayerParams;
    Querystring: { type?: DataLayerDataType };
  }>;
}

const FAKE_TOKEN = `fake_access_token-${Date.now()  }`;

describe('getDataLayerData', () => {
  const FAKE_FRONTEND_URL = 'http://fake-frontend-url.com:2025';
  let mockRaw: any;
  let mockSocketOn: any;
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('FRONTEND_URL', FAKE_FRONTEND_URL);
    mockSocketOn = vi.fn();
    mockRaw = {
      context: {},
      writeHead: vi.fn(),
      write: vi.fn(),
      end: vi.fn(),
      socket: {
        on: mockSocketOn,
        setTimeout: vi.fn(),
        setNoDelay: vi.fn(),
      },
    };
    vi.mocked(getDataLayerByIdService).mockResolvedValue({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Data Layer',
    } as any);
    vi.mocked(MapModel.findAll).mockResolvedValue([
      {
        id: 'map-1',
        scope_type: MapScope.PUBLIC,
        owner_id: 'user-123',
      },
    ] as any);
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: {
        sub: 'user-123',
        roles: [Roles.TECHNICIAN],
      },
      roles: [Roles.TECHNICIAN],
    } as any);
    vi.mocked(getMapsUsingDataLayer).mockResolvedValue([
      {
        id: 'map-1',
        scope: MapScope.PUBLIC,
        owner: 'user-123',
      },
    ]);
  });

  test('should return status 200 and data layer data on success', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = createMockFastifyRequest({
      params: { dataLayerId },
      cookies: { access_token: FAKE_TOKEN },
      query: { type: DataLayerDataType.GEO },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    const mockFetchedData = {
      data: [{ key: 'value' }],
      properties: ['feat1'],
      bounds: null,
      errors: [],
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);
    await getDataLayerData(mockRequest, mockReply as any);
    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.GEO,
      undefined
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should return status 400 if dataLayerId is missing', async () => {
    const mockRequest = {
      params: {},
      query: {},
      raw: { context: {} },
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details: 'dataLayerId is required',
    });
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should return status 403 when user does not have access to data layer', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = createMockFastifyRequest({
      params: { dataLayerId },
      cookies: { access_token: FAKE_TOKEN },
      query: { type: DataLayerDataType.GEO },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    vi.mocked(getMapsUsingDataLayer).mockResolvedValue([
      {
        id: 'map-1',
        scope: MapScope.PRIVATE,
        owner: 'other-user',
      },
    ]);
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: {
        sub: 'user-123',
        roles: [Roles.USER],
      },
      roles: [Roles.USER],
    } as any);
    await getDataLayerData(mockRequest, mockReply as any);
    expect(mockReply.status).toHaveBeenCalledWith(403);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details: 'Access denied',
    });
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should return status 400 when data layer is not found', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = createMockFastifyRequest({
      params: { dataLayerId },
      cookies: { access_token: FAKE_TOKEN },
      query: { type: DataLayerDataType.GEO },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    vi.mocked(getDataLayerByIdService).mockResolvedValue(undefined as any);
    await getDataLayerData(mockRequest, mockReply as any);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details: 'Data layer not found',
    });
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should return status 200 and data layer data when type is "base"', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: {},
      cookies: { access_token: FAKE_TOKEN },
      query: { type: DataLayerDataType.BASE },
      raw: { context: {} },
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    const mockFetchedData = {
      data: [{ key: 'value_base' }],
      properties: ['feat_base'],
      errors: [],
      bounds: null,
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.BASE,
      undefined
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should return status 400 if fetchDataLayerData fails', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: {},
      cookies: { access_token: FAKE_TOKEN },
      query: { type: DataLayerDataType.GEO },
      raw: { context: {} },
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    vi.mocked(fetchDataLayerData).mockRejectedValue(
      new Error('Data fetch error')
    );
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.GEO,
      undefined
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details:
        'The requested resource was not found',
    });
  });

  test('should default to GEO type when type is not provided', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: {},
      cookies: { access_token: FAKE_TOKEN },
      query: {},
      raw: { context: {} },
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    const mockFetchedData = {
      data: [{ key: 'value_default_geo' }],
      properties: ['feat_default_geo'],
      errors: [],
      bounds: null,
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.GEO,
      undefined
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should default to GEO type when an invalid type is provided', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: {},
      cookies: { access_token: FAKE_TOKEN },
      query: { type: 'invalid_type' },
      raw: { context: {} },
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    const mockFetchedData = {
      data: [{ key: 'value_invalid_type_geo' }],
      properties: ['feat_invalid_type_geo'],
      errors: [],
      bounds: null,
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.GEO,
      undefined
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should handle successful SSE request', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: { accept: 'text/event-stream' },
      cookies: { access_token: FAKE_TOKEN },
      query: {},
      raw: mockRaw,
      socket: mockRaw.socket,
    };
    const sseMock = vi.fn();
    const endMock = vi.fn();
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
      sse: sseMock,
      sseContext: { source: { end: endMock } },
    };
    vi.mocked(
      dataLayerDataStreamService.streamDataLayerData
    ).mockImplementation(async (id, streamer) => {
      streamer.write({ key: 'value' });
      streamer.close();
    });
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(mockReply.raw.writeHead).toHaveBeenCalledWith(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache,no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': FAKE_FRONTEND_URL,
      'Access-Control-Allow-Credentials': 'true',
      'X-Accel-Buffering': 'no',
      'X-No-Compression': 'true',
    });
    expect(dataLayerDataStreamService.streamDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      expect.any(Object),
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.GEO,
      undefined
    );
    expect(sseMock).toHaveBeenCalledWith({ key: 'value' });
    expect(endMock).toHaveBeenCalled();
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should return status 400 for SSE request if dataLayerId is missing', async () => {
    const mockRequest = {
      params: {},
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
      query: {},
      raw: mockRaw,
    };
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
    };
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details: 'dataLayerId is required',
    });
    expect(mockReply.raw.writeHead).not.toHaveBeenCalled();
    expect(
      dataLayerDataStreamService.streamDataLayerData
    ).not.toHaveBeenCalled();
    expect(fetchDataLayerData).not.toHaveBeenCalled();
  });

  test('should handle SSE error after headers sent', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: { accept: 'text/event-stream' },
      cookies: { access_token: FAKE_TOKEN },
      query: {},
      raw: mockRaw,
      socket: mockRaw.socket,
    };
    const sseMock = vi.fn();
    const endMock = vi.fn();
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
      sse: sseMock,
      sseContext: { source: { end: endMock } },
    };
    vi.mocked(
      dataLayerDataStreamService.streamDataLayerData
    ).mockImplementation(async () => {
      throw new Error('SSE streaming error');
    });
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(mockReply.raw.writeHead).toHaveBeenCalledWith(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache,no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': FAKE_FRONTEND_URL,
      'Access-Control-Allow-Credentials': 'true',
      'X-Accel-Buffering': 'no',
      'X-No-Compression': 'true',
    });
    expect(sseMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details: 'Error: SSE streaming error',
    });
    expect(endMock).toHaveBeenCalled();
    expect(mockReply.status).not.toHaveBeenCalled();
    expect(mockReply.send).not.toHaveBeenCalled();
  });

  test('should register onClientDisconnect callback for SSE requests', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = createMockFastifyRequest({
      params: { dataLayerId },
      headers: { accept: 'text/event-stream' },
      cookies: { access_token: FAKE_TOKEN },
      query: {},
      raw: mockRaw,
    });
    const sseMock = vi.fn();
    const endMock = vi.fn();
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
      sse: sseMock,
      sseContext: { source: { end: endMock } },
    };
    vi.mocked(
      dataLayerDataStreamService.streamDataLayerData
    ).mockImplementation(async (id, streamer) => {
      streamer.onClientDisconnect(() => {});
      streamer.close();
    });
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(mockSocketOn).toHaveBeenCalledWith('close', expect.any(Function));
  });

  test('should include batch property in response when batchResponse.batch exists', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = createMockFastifyRequest({
      params: { dataLayerId },
      cookies: { access_token: FAKE_TOKEN },
      query: { type: DataLayerDataType.GEO },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    const mockFetchedData = {
      data: [{ key: 'value' }],
      properties: ['feat1'],
      bounds: null,
      errors: [],
      attribution: 'Test Attribution',
      batch: {
        batch: {
          parameters: [
            {
              id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b',
              name: 'Budget Valencia',
              type: 'numeric',
              unit: '€',
              values: ['5000000'],
            },
          ],
          executions: [
            {
              id: '7cc23004-9770-4d42-a88d-639a4b0442fb',
              parameters: [
                { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '5000000' },
              ],
            },
          ],
        },
        errors: [],
      },
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);
    await getDataLayerData(mockRequest, mockReply as any);
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith({
      data: mockFetchedData.data,
      properties: mockFetchedData.properties,
      errors: mockFetchedData.errors,
      bounds: mockFetchedData.bounds,
      attribution: mockFetchedData.attribution,
      batch: mockFetchedData.batch.batch,
    });
  });

  test('should pass bid parameter to fetchDataLayerData for REST requests', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const bid = 'test-batch-id-123';
    const mockRequest = createMockFastifyRequest({
      params: { dataLayerId },
      cookies: { access_token: FAKE_TOKEN },
      query: { type: DataLayerDataType.GEO, bid },
    });
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    const mockFetchedData = {
      data: [{ key: 'value' }],
      properties: ['feat1'],
      bounds: null,
      errors: [],
      attribution: 'Test Attribution',
    };
    vi.mocked(fetchDataLayerData).mockResolvedValue(mockFetchedData);
    await getDataLayerData(mockRequest, mockReply as any);
    expect(fetchDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.GEO,
      bid
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
  });

  test('should pass bid parameter to streamDataLayerData for SSE requests', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const bid = 'test-batch-id-456';
    const mockRequest = {
      params: { dataLayerId },
      headers: { accept: 'text/event-stream' },
      cookies: { access_token: FAKE_TOKEN },
      query: { bid },
      raw: mockRaw,
      socket: mockRaw.socket,
    };
    const sseMock = vi.fn();
    const endMock = vi.fn();
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
      raw: mockRaw,
      sse: sseMock,
      sseContext: { source: { end: endMock } },
    };
    vi.mocked(
      dataLayerDataStreamService.streamDataLayerData
    ).mockImplementation(async (id, streamer) => {
      streamer.write({ key: 'value' });
      streamer.close();
    });
    await getDataLayerData(mockRequest as any, mockReply as any);
    expect(dataLayerDataStreamService.streamDataLayerData).toHaveBeenCalledWith(
      dataLayerId,
      expect.any(Object),
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      DataLayerDataType.GEO,
      bid
    );
    expect(sseMock).toHaveBeenCalledWith({ key: 'value' });
    expect(endMock).toHaveBeenCalled();
  });
});

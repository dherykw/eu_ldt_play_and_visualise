// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getDataLayerData } from '../../../src/controllers/dataLayer.controller';
import {
  fetchDataLayerData,
  getDataFromAPI,
  getDataFromDB,
} from '../../../src/services/dataLayerData.service';
import { getDataLayerByIdService } from '../../../src/services/dataLayer.service';
import * as dataLayerDataStreamService from '../../../src/services/dataLayerDataStream.service';
import {
  DataLayerDataType,
  DataLayerParams,
} from '../../../src/types/dataLayer.types';
import { getAPIAuthInfo } from '../../../src/utils/dataLayerData/getAPIAuthInfo';
import { getUCSToken } from '../../../src/utils/dataLayerData/getUCSToken';
import { serializeErrorForLogging } from '../../../src/utils/errorUtils';

vi.mock('../../../src/services/dataLayerData.service', () => ({
  fetchDataLayerData: vi.fn(),
  getDataFromDB: vi.fn(),
  getDataFromAPI: vi.fn(),
}));
vi.mock('../../../src/services/dataLayer.service', () => ({
  getDataLayerByIdService: vi.fn(),
}));
vi.mock('../../../src/services/dataLayerDataStream.service', () => ({
  streamDataLayerData: vi.fn(),
}));
vi.mock('../../../src/utils/errorUtils', () => ({
  serializeErrorForLogging: vi.fn(),
}));

function createMockFastifyRequest({
  params = {},
  headers = {},
  query = {},
  raw = undefined,
}: Partial<{
  params: any;
  headers: any;
  query: any;
  raw: any;
}>): FastifyRequest<{
  Params: DataLayerParams;
  Querystring: { type?: DataLayerDataType };
}> {
  return {
    params,
    headers,
    query,
    raw: raw ?? { context: {} },
    // Add socket property for SSE disconnect logic
    socket: raw?.socket,
  } as unknown as FastifyRequest<{
    Params: DataLayerParams;
    Querystring: { type?: DataLayerDataType };
  }>;
}

describe('getDataLayerData', () => {
  const FAKE_FRONTEND_URL = 'http://fake-frontend-url.com:2025';
  let mockRaw: any;
  let mockSocketOn: any;
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('FRONTEND_URL', FAKE_FRONTEND_URL);
    vi.mocked(serializeErrorForLogging).mockImplementation(() => {});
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
    vi.mocked(serializeErrorForLogging).mockImplementation(() => {});
    // Mock getDataLayerByIdService to return a valid data layer
    vi.mocked(getDataLayerByIdService).mockResolvedValue({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Data Layer',
    } as any);
  });

  test('should return status 200 and data layer data on success', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = createMockFastifyRequest({
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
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
      DataLayerDataType.GEO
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

  test('should return status 200 and data layer data when type is "base"', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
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
      DataLayerDataType.BASE
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should return status 400 if fetchDataLayerData fails', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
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
      DataLayerDataType.GEO
    );
    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Error retrieving data layer data',
      details:
        'The requested resource was not found or an error occurred while fetching the data',
    });
  });

  test('should default to GEO type when type is not provided', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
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
      DataLayerDataType.GEO
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should default to GEO type when an invalid type is provided', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: { cookie: 'test_cookie_string' },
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
      DataLayerDataType.GEO
    );
    expect(mockReply.status).toHaveBeenCalledWith(200);
    expect(mockReply.send).toHaveBeenCalledWith(mockFetchedData);
  });

  test('should handle successful SSE request', async () => {
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const mockRequest = {
      params: { dataLayerId },
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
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
      }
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
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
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
      headers: { accept: 'text/event-stream', cookie: 'test_cookie_string' },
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
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { IFilter, IFilterOperator } from '../../../../src/config/interfaces';
import { CustomError, FetchApiService } from '../../../../src/services/api';

// Helper function to create a mock Response object
const createMockResponse = (
  ok: boolean,
  status: number,
  json: () => Promise<unknown>,
  statusText = '',
  text?: () => Promise<string>,
): Response => ({
  ok,
  status,
  json,
  headers: new Headers(),
  statusText,
  type: 'basic',
  url: '',
  redirected: false,
  clone: () => ({}) as Response,
  body: null,
  bodyUsed: false,
  arrayBuffer: async () => new ArrayBuffer(0),
  blob: async () => new Blob(),
  formData: async () => new FormData(),
  text: text ?? (async () => JSON.stringify(await json())),
  bytes: async () => new Uint8Array(0),
});

describe('FetchApiService', () => {
  const baseURL = 'http://localhost:3000/api';
  let apiService: FetchApiService;

  beforeEach(() => {
    apiService = new FetchApiService(baseURL);
    global.fetch = jest.fn();
    Object.defineProperty(globalThis, 'location', {
      value: { href: '' },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should correctly set the baseURL when no trailing slash is provided', () => {
    const service = new FetchApiService('http://localhost:8080/api');
    expect(service.baseURL).toBe('http://localhost:8080/api');
  });

  it('should correctly set the baseURL when a trailing slash is provided', () => {
    const service = new FetchApiService('http://localhost:8080/api/');
    expect(service.baseURL).toBe('http://localhost:8080/api');
  });

  describe('request', () => {
    it('should make a generic API call with the specified method and options', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = 'test-resource';
      const method = 'POST';
      const options: RequestInit = {
        body: JSON.stringify({ key: 'value' }),
        headers: { 'X-Custom-Header': 'test' },
      };

      const result = await apiService.request(resourceName, method, options);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/${resourceName}`,
        expect.objectContaining({
          method,
          credentials: 'include',
          body: options.body,
          headers: expect.any(Headers),
        }),
      );
      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const passedHeaders = fetchCall[1].headers as Headers;
      expect(passedHeaders.get('X-Custom-Header')).toBe('test');
      expect(passedHeaders.has('Content-Type')).toBe(true);
      expect(result).toEqual(mockData);
    });

    it('should make a generic API call when resourceName has a leading slash', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = '/test-resource';
      const method = 'GET';

      const result = await apiService.request(resourceName, method);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/test-resource`,
        expect.objectContaining({
          method,
          credentials: 'include',
        }),
      );
      expect(result).toEqual(mockData);
    });

    it('should handle undefined options gracefully', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = 'test-resource';
      const method = 'GET';

      const result = await apiService.request(resourceName, method);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/${resourceName}`,
        expect.objectContaining({
          method,
          credentials: 'include',
        }),
      );
      expect(result).toEqual(mockData);
    });

    it('should handle undefined options.headers gracefully', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = 'test-resource';
      const method = 'GET';
      const options: RequestInit = {
        body: JSON.stringify({ key: 'value' }),
        headers: undefined,
      };

      const result = await apiService.request(resourceName, method, options);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/${resourceName}`,
        expect.objectContaining({
          method,
          credentials: 'include',
          body: options.body,
          headers: expect.any(Headers),
        }),
      );
      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const passedHeaders = fetchCall[1].headers as Headers;
      expect(passedHeaders.has('Content-Type')).toBe(true);
      expect(result).toEqual(mockData);
    });

    it('should handle undefined options.body gracefully', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = 'test-resource';
      const method = 'POST';
      const options: RequestInit = {
        body: undefined,
        headers: { 'X-Custom-Header': 'test' },
      };

      const result = await apiService.request(resourceName, method, options);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/${resourceName}`,
        expect.objectContaining({
          method,
          credentials: 'include',
          body: undefined,
          headers: expect.any(Headers),
        }),
      );
      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const passedHeaders = fetchCall[1].headers as Headers;
      expect(passedHeaders.get('X-Custom-Header')).toBe('test');
      expect(passedHeaders.has('Content-Type')).toBe(false);
      expect(result).toEqual(mockData);
    });

    it('should make a generic API call with GET method', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = 'test-resource';
      const method = 'GET';

      const result = await apiService.request(resourceName, method);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/${resourceName}`,
        expect.objectContaining({
          method,
          credentials: 'include',
        }),
      );
      expect(result).toEqual(mockData);
    });

    it('should make a generic API call with PUT method', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = 'test-resource';
      const method = 'PUT';
      const options: RequestInit = {
        body: JSON.stringify({ key: 'value' }),
      };

      const result = await apiService.request(resourceName, method, options);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/${resourceName}`,
        expect.objectContaining({
          method,
          credentials: 'include',
          body: options.body,
        }),
      );
      expect(result).toEqual(mockData);
    });

    it('should make a generic API call with DELETE method', async () => {
      const mockData = { message: 'Success' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const resourceName = 'test-resource';
      const method = 'DELETE';

      const result = await apiService.request(resourceName, method);

      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/${resourceName}`,
        expect.objectContaining({
          method,
          credentials: 'include',
        }),
      );
      expect(result).toEqual(mockData);
    });

    it('should throw CustomError for non-ok responses', async () => {
      const errorMessage = 'Not Found';
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(false, 404, async () => ({ message: errorMessage })),
      );

      await expect(apiService.request('test-resource', 'GET')).rejects.toThrow(
        new CustomError(errorMessage, '404'),
      );
    });

    it('should throw CustomError if response body is undefined for 204 status', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(
          true,
          204,
          async () => {
            throw new Error('Should not parse JSON for 204');
          },
          'No Content',
        ),
      );

      await expect(apiService.request('test-resource', 'DELETE')).rejects.toThrow(
        new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
      );
    });

    it('should throw CustomError if response body is undefined for non-204 status', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => undefined),
      );

      await expect(apiService.request('test-resource', 'GET')).rejects.toThrow(
        new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
      );
    });

    it('should throw CustomError for JSON parse errors on non-ok responses', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(
          false,
          500,
          async () => {
            throw new Error('Invalid JSON');
          },
          'Internal Server Error',
          async () => 'Not JSON',
        ),
      );

      await expect(apiService.request('test-resource', 'GET')).rejects.toThrow(
        new CustomError('Failed to parse response as JSON', 'JSON_PARSE_ERROR'),
      );
    });
  });

  describe('getAll', () => {
    it('should fetch all resources', async () => {
      const mockData = [{ id: '1', name: 'Test' }];
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const result = await apiService.getAll('items');
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/items`, { credentials: 'include' });
    });

    it('should fetch resources when resourceName has a leading slash', async () => {
      const mockData = [{ id: '1', name: 'Test' }];
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const result = await apiService.getAll('/items');
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/items`, { credentials: 'include' });
    });

    it('should include filters in getAll request', async () => {
      const mockData = [{ id: '1', name: 'Filtered Test' }];
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const filters: IFilter[] = [{ field: 'name', op: IFilterOperator.LK, value: 'test' }];
      const result = await apiService.getAll('items', { filters });
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/items?filters=${encodeURIComponent(JSON.stringify(filters))}`,
        { credentials: 'include' },
      );
    });

    it('should throw CustomError if response body is undefined', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => undefined),
      );

      await expect(apiService.getAll('items')).rejects.toThrow(
        new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
      );
    });

    it('should include other parameters in getAll request', async () => {
      const mockData = [{ id: '1', name: 'Param Test' }];
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData),
      );

      const params = { page: 1, limit: 10 };
      const result = await apiService.getAll('items', params);
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/items?page=1&limit=10`, {
        credentials: 'include',
      });
    });
  });

  describe('create', () => {
    it('should create a resource and return the response body', async () => {
      const mockData = { id: '1', name: 'New Item' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 201, async () => mockData, 'Created'),
      );

      const result = await apiService.create('items', { name: 'New Item' });
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/items`,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'New Item' }),
        }),
      );
    });

    it('should create a resource when resourceName has a leading slash', async () => {
      const mockData = { id: '1', name: 'New Item' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 201, async () => mockData, 'Created'),
      );

      const result = await apiService.create('/items', { name: 'New Item' });
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/items`,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'New Item' }),
        }),
      );
    });

    it('should throw CustomError if response body is undefined for create', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 201, async () => undefined, 'Created'),
      );

      await expect(apiService.create('items', { name: 'New Item' })).rejects.toThrow(
        new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
      );
    });
  });

  describe('update', () => {
    it('should update a resource and return the response body', async () => {
      const mockData = { id: '123', name: 'Updated Item' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData, 'OK'),
      );

      const result = await apiService.update('items', '123', { name: 'Updated Item' });
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/items/123`,
        expect.objectContaining({
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Updated Item' }),
        }),
      );
    });

    it('should update a resource when resourceName has a leading slash', async () => {
      const mockData = { id: '123', name: 'Updated Item' };
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockData, 'OK'),
      );

      const result = await apiService.update('/items', '123', { name: 'Updated Item' });
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/items/123`,
        expect.objectContaining({
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Updated Item' }),
        }),
      );
    });

    it('should throw CustomError if response body is undefined for update', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => undefined, 'OK'),
      );

      await expect(apiService.update('items', '123', { name: 'Updated Item' })).rejects.toThrow(
        new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
      );
    });
  });

  describe('delete', () => {
    it('should delete a resource successfully with 204 No Content', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 204, async () => undefined, 'No Content'),
      );

      await expect(apiService.delete('items', '123')).resolves.toBeUndefined();
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/items/123`,
        expect.objectContaining({
          method: 'DELETE',
          credentials: 'include',
        }),
      );
    });

    it('should delete a resource when resourceName has a leading slash', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 204, async () => undefined, 'No Content'),
      );

      await expect(apiService.delete('/items', '123')).resolves.toBeUndefined();
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/items/123`,
        expect.objectContaining({
          method: 'DELETE',
          credentials: 'include',
        }),
      );
    });

    it('should throw CustomError for non-ok responses on delete', async () => {
      const errorMessage = 'Forbidden';
      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(false, 403, async () => ({ message: errorMessage }), 'Forbidden'),
      );

      await expect(apiService.delete('items', '123')).rejects.toThrow(
        new CustomError(errorMessage, '403'),
      );
    });
  });

  describe('handleResponse', () => {
    it('should return undefined for 204 No Content status', async () => {
      const mockResponse = createMockResponse(
        true,
        204,
        async () => {
          throw new Error('Should not parse JSON for 204');
        },
        'No Content',
      );
      const result = await apiService.handleResponse(mockResponse);
      expect(result).toBeUndefined();
    });

    it('should return undefined for successful non-JSON response', async () => {
      const mockResponse = createMockResponse(
        true,
        200,
        async () => {
          throw new Error('Invalid JSON');
        },
        'OK',
        async () => 'OK',
      );
      const result = await apiService.handleResponse(mockResponse);
      expect(result).toBeUndefined();
    });

    it('should throw CustomError for 401 Unauthorized response', async () => {
      const mockResponse = createMockResponse(
        false,
        401,
        async () => ({ message: 'Unauthorized' }),
        'Unauthorized',
      );
      await expect(apiService.handleResponse(mockResponse)).rejects.toThrow(
        new CustomError('Unauthorized', '401'),
      );
    });

    it('should throw CustomError with message from responseBody.error', async () => {
      const mockResponse = createMockResponse(
        false,
        400,
        async () => ({ error: 'Bad Request from Server' }),
        'Bad Request',
      );
      await expect(apiService.handleResponse(mockResponse)).rejects.toThrow(
        new CustomError('Bad Request from Server', '400'),
      );
    });

    it('should throw CustomError with message from responseBody.details', async () => {
      const mockResponse = createMockResponse(
        false,
        400,
        async () => ({ details: 'Detailed error information' }),
        'Bad Request',
      );
      await expect(apiService.handleResponse(mockResponse)).rejects.toThrow(
        new CustomError('Detailed error information', '400'),
      );
    });

    it('should throw CustomError with default message if no specific message in body', async () => {
      const mockResponse = createMockResponse(
        false,
        500,
        async () => ({}),
        'Internal Server Error',
      );
      await expect(apiService.handleResponse(mockResponse)).rejects.toThrow(
        new CustomError('An error occurred: HTTP error: 500', '500'),
      );
    });

    it('should throw CustomError for JSON parse errors on non-ok responses', async () => {
      const mockResponse = createMockResponse(
        false,
        500,
        async () => {
          throw new Error('Invalid JSON');
        },
        'Internal Server Error',
        async () => 'Not JSON',
      );
      await expect(apiService.handleResponse(mockResponse)).rejects.toThrow(
        new CustomError('Failed to parse response as JSON', 'JSON_PARSE_ERROR'),
      );
    });

    it('should return the response body for a successful 200 OK response', async () => {
      const mockData = { id: '1', name: 'Test' };
      const mockResponse = createMockResponse(true, 200, async () => mockData, 'OK');
      const result = await apiService.handleResponse(mockResponse);
      expect(result).toEqual(mockData);
    });

    it('should throw CustomError with message from responseBody.message', async () => {
      const mockResponse = createMockResponse(
        false,
        400,
        async () => ({ message: 'Error from Server Message' }),
        'Bad Request',
      );
      await expect(apiService.handleResponse(mockResponse)).rejects.toThrow(
        new CustomError('Error from Server Message', '400'),
      );
    });
  });

  describe('subscribeToSse', () => {
    let mockEventSource: {
      onmessage: ((event: MessageEvent) => void) | null;
      onerror: ((event: Event) => void) | null;
      onopen: ((event: Event) => void) | null;
      close: jest.Mock;
    };

    beforeEach(() => {
      mockEventSource = {
        onmessage: null,
        onerror: null,
        onopen: null,
        close: jest.fn(),
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      global.EventSource = jest.fn().mockImplementation(() => mockEventSource) as any;
    });

    it('should create an EventSource with the correct URL and credentials', () => {
      const resourceName = 'events';
      apiService.subscribeToSse(resourceName, jest.fn(), jest.fn());

      expect(global.EventSource).toHaveBeenCalledWith(`${baseURL}/${resourceName}`, {
        withCredentials: true,
      });
    });

    it('should create an EventSource with the correct URL when resourceName has a leading slash', () => {
      const resourceName = '/events';
      apiService.subscribeToSse(resourceName, jest.fn(), jest.fn());

      expect(global.EventSource).toHaveBeenCalledWith(`${baseURL}/events`, {
        withCredentials: true,
      });
    });

    it('should assign onMessage, onError, and onOpen callbacks', () => {
      const onMessageMock = jest.fn();
      const onErrorMock = jest.fn();
      const onOpenMock = jest.fn();

      const eventSource = apiService.subscribeToSse(
        'events',
        onMessageMock,
        onErrorMock,
        onOpenMock,
      );

      expect(eventSource.onmessage).toBe(onMessageMock);
      expect(eventSource.onerror).toBe(onErrorMock);
      expect(eventSource.onopen).toBe(onOpenMock);
    });

    it('should return the EventSource instance', () => {
      const eventSource = apiService.subscribeToSse('events', jest.fn(), jest.fn());
      expect(eventSource).toBe(mockEventSource);
    });

    it('should not assign onOpen if not provided', () => {
      const onMessageMock = jest.fn();
      const onErrorMock = jest.fn();

      const eventSource = apiService.subscribeToSse('events', onMessageMock, onErrorMock);

      expect(eventSource.onmessage).toBe(onMessageMock);
      expect(eventSource.onerror).toBe(onErrorMock);
      expect(eventSource.onopen).toBeNull();
    });
  });

  describe('Server-Side Pagination', () => {
    const TOTAL_ITEMS = 50;
    const DEFAULT_PAGE_SIZE = 10;
    const LARGE_PAGE_SIZE = 20;
    const FILTERED_TOTAL = 25;

    const generateMunicipalities = (start: number, count: number, prefix = 'Municipality') => {
      return Array.from({ length: count }, (_, i) => ({
        id: String(start + i),
        name: `${prefix} ${start + i}`,
      }));
    };

    const createPaginatedResponse = (
      data: { id: string; name: string }[],
      page: number,
      pageSize: number,
      total: number,
    ) => ({
      data,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });

    it('should return paginated response with data and pagination properties', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateMunicipalities(1, DEFAULT_PAGE_SIZE),
        1,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );

      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockPaginatedResponse),
      );

      const result = await apiService.getAll('municipalities', { page: 1, pageSize: 10 });

      expect(result).toEqual(mockPaginatedResponse);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/municipalities?page=1&pageSize=10`, {
        credentials: 'include',
      });
    });

    it('should fetch second page with correct pagination metadata', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateMunicipalities(11, DEFAULT_PAGE_SIZE),
        2,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );

      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockPaginatedResponse),
      );

      const result = await apiService.getAll('municipalities', { page: 2, pageSize: 10 });

      expect(result).toEqual(mockPaginatedResponse);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/municipalities?page=2&pageSize=10`, {
        credentials: 'include',
      });
    });

    it('should fetch last page with remaining items', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateMunicipalities(41, DEFAULT_PAGE_SIZE),
        5,
        DEFAULT_PAGE_SIZE,
        TOTAL_ITEMS,
      );

      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockPaginatedResponse),
      );

      const result = await apiService.getAll('municipalities', { page: 5, pageSize: 10 });

      expect(result).toEqual(mockPaginatedResponse);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/municipalities?page=5&pageSize=10`, {
        credentials: 'include',
      });
    });

    it('should handle different page size', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateMunicipalities(1, LARGE_PAGE_SIZE),
        1,
        LARGE_PAGE_SIZE,
        TOTAL_ITEMS,
      );

      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockPaginatedResponse),
      );

      const result = await apiService.getAll('municipalities', { page: 1, pageSize: 20 });

      expect(result).toEqual(mockPaginatedResponse);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/municipalities?page=1&pageSize=20`, {
        credentials: 'include',
      });
    });

    it('should include filters with pagination parameters', async () => {
      const mockPaginatedResponse = createPaginatedResponse(
        generateMunicipalities(1, DEFAULT_PAGE_SIZE, 'Test Municipality'),
        1,
        DEFAULT_PAGE_SIZE,
        FILTERED_TOTAL,
      );

      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockPaginatedResponse),
      );

      const filters: IFilter[] = [{ field: 'name', op: IFilterOperator.LK, value: 'test' }];
      const result = await apiService.getAll('municipalities', { filters, page: 1, pageSize: 10 });

      const encodedFilters = encodeURIComponent(JSON.stringify(filters));
      expect(result).toEqual(mockPaginatedResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseURL}/municipalities?filters=${encodedFilters}&page=1&pageSize=10`,
        { credentials: 'include' },
      );
    });

    it('should handle empty result set with pagination', async () => {
      const mockPaginatedResponse = createPaginatedResponse([], 1, DEFAULT_PAGE_SIZE, 0);

      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockPaginatedResponse),
      );

      const result = await apiService.getAll('municipalities', { page: 1, pageSize: 10 });

      expect(result).toEqual(mockPaginatedResponse);
      expect(global.fetch).toHaveBeenCalledWith(`${baseURL}/municipalities?page=1&pageSize=10`, {
        credentials: 'include',
      });
    });

    it('should work with non-paginated responses', async () => {
      const mockNonPaginatedResponse = generateMunicipalities(1, 3, 'Item');

      (global.fetch as jest.Mock).mockResolvedValueOnce(
        createMockResponse(true, 200, async () => mockNonPaginatedResponse),
      );

      const result = await apiService.getAll('items');

      expect(result).toEqual(mockNonPaginatedResponse);
      expect(Array.isArray(result)).toBe(true);
    });
  });
});

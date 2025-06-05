import { CustomError, FetchApiService, GetAllParams } from '../../../../src/services/api';

const mockFetch = jest.fn();
global.fetch = mockFetch;

interface Test {
  id: number;
  name: string;
}

describe('FetchApiService', () => {
  const baseURL = 'http://test:3000/api';
  let apiService: FetchApiService;

  beforeEach(() => {
    apiService = new FetchApiService(baseURL);
    mockFetch.mockClear();
  });

  it('should call getAll with the correct URL and params', async () => {
    const resourceName = 'tests';
    const params: GetAllParams = { limit: 10 };
    const expectedURL = `${baseURL}/${resourceName}?limit=10`;
    const mockResponse: Test[] = [{ id: 1, name: 'John Doe' }];

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    await apiService.getAll(resourceName, params);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(expectedURL, { credentials: 'include' });
  });

  it('should return the correct data when getAll is successful', async () => {
    const resourceName = 'tests';
    const params: GetAllParams = { limit: 10 };
    const mockResponse: Test[] = [{ id: 1, name: 'John Doe' }];

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const response = await apiService.getAll(resourceName, params);

    expect(response).toEqual(mockResponse);
  });

  it('should throw an error when getAll is unsuccessful with 400 status', async () => {
    const resourceName = 'tests';
    const params: GetAllParams = { limit: 10 };

    const expectedError = {
      error: 'Error fetching datasources',
      details: 'Cannot convert undefined or null to object',
    };
    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve(expectedError),
    });

    try {
      await apiService.getAll(resourceName, params);
    } catch (error) {
      const customError = error as CustomError;
      expect(customError.message).toBe(expectedError.error);
      expect(customError.code).toBe(String(400));
    }
  });

  it('should throw a generic error when getAll is unsuccessful with 500 status', async () => {
    const resourceName = 'tests';
    const params: GetAllParams = { limit: 10 };

    const expectedError = {
      error: 'Internal Server Error',
      details: 'Something went wrong on the server',
    };
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve(expectedError),
    });

    try {
      await apiService.getAll(resourceName, params);
    } catch (error) {
      const customError = error as CustomError;
      expect(customError.message).toBe(expectedError.error);
      expect(customError.code).toBe(String(500));
    }
  });

  it('should throw a CustomError with NO_CONTENT_ERROR code when getAll receives a non-JSON but successful response', async () => {
    const resourceName = 'tests';
    const params: GetAllParams = { limit: 10 };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.reject(new Error('Invalid JSON')), // Simulate non-JSON response
    });

    await expect(apiService.getAll(resourceName, params)).rejects.toThrow(
      new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
    );
  });

  it('should throw a CustomError with JSON_PARSE_ERROR code when getAll receives a non-JSON and unsuccessful response', async () => {
    const resourceName = 'tests';
    const params: GetAllParams = { limit: 10 };

    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.reject(new Error('Invalid JSON')), // Simulate non-JSON response
    });

    await expect(apiService.getAll(resourceName, params)).rejects.toThrow(
      new CustomError('Failed to parse response as JSON', 'JSON_PARSE_ERROR'),
    );
  });

  it('should call create with the correct URL, method, headers, body, and credentials', async () => {
    const resourceName = 'tests';
    const data = { name: 'New Test' };
    const expectedURL = `${baseURL}/${resourceName}`;

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    });

    await apiService.create(resourceName, data);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(expectedURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });
  });

  it('should return the correct data when create is successful', async () => {
    const resourceName = 'tests';
    const data = { name: 'New Test' };
    const mockResponse = { id: 2, name: 'New Test' };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const response = await apiService.create(resourceName, data);

    expect(response).toEqual(mockResponse);
  });

  it('should throw an error when create is unsuccessful with 400 status', async () => {
    const resourceName = 'tests';
    const data = { name: 'New Test' };

    const expectedError = {
      error: 'Error creating resource',
      details: 'Invalid data provided',
    };
    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve(expectedError),
    });

    try {
      await apiService.create(resourceName, data);
    } catch (error) {
      const customError = error as CustomError;
      expect(customError.message).toBe(expectedError.error);
      expect(customError.code).toBe(String(400));
    }
  });

  it('should throw an error when create is unsuccessful with 401 status', async () => {
    const resourceName = 'tests';
    const data = { name: 'New Test' };

    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    });

    await expect(apiService.create(resourceName, data)).rejects.toThrowError('Unauthorized');
  });

  it('should throw a CustomError with NO_CONTENT_ERROR code when create receives a 204 No Content response', async () => {
    const resourceName = 'tests';
    const data = { name: 'New Test' };

    mockFetch.mockResolvedValue({
      ok: true,
      status: 204,
      json: () => Promise.resolve(undefined),
    });

    await expect(apiService.create(resourceName, data)).rejects.toThrow(
      new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
    );
  });

  it('should call update with the correct URL, method, headers, body, and credentials', async () => {
    const resourceName = 'tests';
    const id = '123';
    const data = { name: 'Updated Test' };
    const expectedURL = `${baseURL}/${resourceName}/${id}`;

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    });

    await apiService.update(resourceName, id, data);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(expectedURL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });
  });

  it('should return the correct data when update is successful', async () => {
    const resourceName = 'tests';
    const id = '123';
    const data = { name: 'Updated Test' };
    const mockResponse = { id: 123, name: 'Updated Test' };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const response = await apiService.update(resourceName, id, data);

    expect(response).toEqual(mockResponse);
  });

  it('should throw an error when update is unsuccessful with 400 status', async () => {
    const resourceName = 'tests';
    const id = '123';
    const data = { name: 'Updated Test' };

    const expectedError = {
      error: 'Error updating resource',
      details: 'Invalid data provided',
    };
    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve(expectedError),
    });

    try {
      await apiService.update(resourceName, id, data);
    } catch (error) {
      const customError = error as CustomError;
      expect(customError.message).toBe(expectedError.error);
      expect(customError.code).toBe(String(400));
    }
  });

  it('should throw an error when update is unsuccessful with 401 status', async () => {
    const resourceName = 'tests';
    const id = '123';
    const data = { name: 'Updated Test' };

    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    });

    await expect(apiService.update(resourceName, id, data)).rejects.toThrowError('Unauthorized');
  });

  it('should throw a CustomError with NO_CONTENT_ERROR code when update receives a 204 No Content response', async () => {
    const resourceName = 'tests';
    const id = '123';
    const data = { name: 'Updated Test' };

    mockFetch.mockResolvedValue({
      ok: true,
      status: 204,
      json: () => Promise.resolve(undefined),
    });

    await expect(apiService.update(resourceName, id, data)).rejects.toThrow(
      new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR'),
    );
  });

  it('should call delete with the correct URL, method, and credentials', async () => {
    const resourceName = 'tests';
    const id = '123';
    const expectedURL = `${baseURL}/${resourceName}/${id}`;

    mockFetch.mockResolvedValue({
      ok: true,
      status: 204, // Explicitly set 204 status for no content
      json: () => Promise.resolve(undefined), // Simulate no content
    });

    await apiService.delete(resourceName, id);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(expectedURL, {
      method: 'DELETE',
      credentials: 'include',
    });
  });

  it('should not return data when delete is successful', async () => {
    const resourceName = 'tests';
    const id = '123';

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    });

    const response = await apiService.delete(resourceName, id);

    expect(response).toBeUndefined();
  });

  it('should throw an error when delete is unsuccessful with 400 status', async () => {
    const resourceName = 'tests';
    const id = '123';

    const expectedError = {
      error: 'Error deleting resource',
      details: 'Resource not found',
    };
    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve(expectedError),
    });

    try {
      await apiService.delete(resourceName, id);
    } catch (error) {
      const customError = error as CustomError;
      expect(customError.message).toBe(expectedError.error);
      expect(customError.code).toBe(String(400));
    }
  });

  it('should throw an error when delete is unsuccessful with 401 status', async () => {
    const resourceName = 'tests';
    const id = '123';

    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    });

    await expect(apiService.delete(resourceName, id)).rejects.toThrowError('Unauthorized');
  });
});

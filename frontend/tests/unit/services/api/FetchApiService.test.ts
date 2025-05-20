import { FetchApiService, GetAllParams, GetAllResponse } from '../../../../src/services/api';

const mockFetch = jest.fn();
global.fetch = mockFetch;

interface User {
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
    const resourceName = 'users';
    const params: GetAllParams = { limit: 10 };
    const expectedURL = `${baseURL}/${resourceName}?limit=10`;
    const mockResponse: GetAllResponse<User> = { total: 100, data: [{ id: 1, name: 'John Doe' }] };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    await apiService.getAll(resourceName, params);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(expectedURL, { credentials: 'include' });
  });

  it('should return the correct data when getAll is successful', async () => {
    const resourceName = 'users';
    const params: GetAllParams = { limit: 10 };
    const mockResponse: GetAllResponse<User> = { total: 100, data: [{ id: 1, name: 'John Doe' }] };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const response = await apiService.getAll(resourceName, params);

    expect(response).toEqual(mockResponse);
  });

  it('should throw an error when getAll is unsuccessful with 400 status', async () => {
    const resourceName = 'users';
    const params: GetAllParams = { limit: 10 };

    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
    });

    await expect(apiService.getAll(resourceName, params)).rejects.toThrowError('HTTP error: 400');
  });

  it('should throw an error when getAll is unsuccessful with 401 status', async () => {
    const resourceName = 'users';
    const params: GetAllParams = { limit: 10 };

    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
    });

    await expect(apiService.getAll(resourceName, params)).rejects.toThrowError('Unauthorized');
  });
});

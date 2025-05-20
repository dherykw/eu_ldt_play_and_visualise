import {
  DataService,
  IApiService,
  GetAllParams,
  GetAllResponse,
} from '../../../../src/services/api';

interface TestResource {
  id: number;
  name: string;
}

describe('DataService', () => {
  let mockApiService: IApiService;
  let dataService: DataService;

  beforeEach(() => {
    mockApiService = {
      getAll: jest.fn(),
    };
    dataService = new DataService(mockApiService);
  });

  it('should call getAll on the apiService with the correct parameters', async () => {
    const resourceName = 'test';
    const params: GetAllParams = { limit: 10 };
    const mockResponse: GetAllResponse<TestResource> = {
      total: 100,
      data: [{ id: 1, name: 'John Doe' }],
    };
    (mockApiService.getAll as jest.Mock).mockResolvedValue(mockResponse);

    const response = await dataService.getAll(resourceName, params);

    expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
    expect(mockApiService.getAll).toHaveBeenCalledWith(resourceName, params);
    expect(response).toEqual(mockResponse);
  });
});

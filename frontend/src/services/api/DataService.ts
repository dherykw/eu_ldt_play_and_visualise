import { IApiService, GetAllParams, GetAllResponse } from './IApiService';

class DataService {
  private readonly apiService: IApiService;

  constructor(apiService: IApiService) {
    this.apiService = apiService;
  }

  async getAll<T>(resourceName: string, params?: GetAllParams): Promise<GetAllResponse<T>> {
    return this.apiService.getAll<T>(resourceName, params);
  }
}

export default DataService;

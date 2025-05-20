import { IApiService, GetAllParams, GetAllResponse } from './IApiService';

class FetchApiService implements IApiService {
  baseURL: string;

  private readonly errorMessage: string = 'An error occurred';

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  async getAll<T>(resourceName: string, params?: GetAllParams): Promise<GetAllResponse<T>> {
    const url = new URL(`${this.baseURL}/${resourceName}`);
    if (params) {
      Object.keys(params).forEach((key) => {
        url.searchParams.append(key, String(params[key as keyof typeof params]));
      });
    }
    const response = await fetch(url.toString(), { credentials: 'include' });
    return this.handleResponse(response);
  }

  private async handleResponse<T>(response: Response): Promise<GetAllResponse<T>> {
    if (!response.ok) {
      this.handleError(response.status);
    }
    return response.json();
  }

  private handleError(status: number): void {
    switch (status) {
      case 401:
        throw new Error(`${this.errorMessage}: Unauthorized`); // Replace with your actual UnauthorizedError
      default:
        throw new Error(`${this.errorMessage}: HTTP error: ${status}`);
    }
  }
}

export default FetchApiService;

import { IApiService, GetAllParams, CustomError } from './IApiService';

class FetchApiService implements IApiService {
  baseURL: string;

  private readonly errorMessage: string = 'An error occurred';

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  async getAll<T>(resourceName: string, params?: GetAllParams): Promise<T[]> {
    const url = new URL(`${this.baseURL}/${resourceName}`);
    if (params) {
      Object.keys(params).forEach((key) => {
        url.searchParams.append(key, String(params[key as keyof typeof params]));
      });
    }
    const response = await fetch(url.toString(), { credentials: 'include' });
    const responseBody = await this.handleResponse<T[]>(response);
    return responseBody;
  }

  async create<T, R>(resourceName: string, data: T): Promise<R> {
    const url = `${this.baseURL}/${resourceName}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });
    return this.handleResponse<R>(response);
  }

  async update<T, R>(resourceName: string, id: string, data: T): Promise<R> {
    const url = `${this.baseURL}/${resourceName}/${id}`;
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });
    return this.handleResponse<R>(response);
  }

  async delete(resourceName: string, id: string): Promise<void> {
    const url = `${this.baseURL}/${resourceName}/${id}`;
    const response = await fetch(url, {
      method: 'DELETE',
      credentials: 'include',
    });
    await this.handleResponse<void>(response);
  }

  private async handleResponse<R>(response: Response): Promise<R> {
    const responseBody = await response.json();
    if (!response.ok) {
      let message = `${this.errorMessage}: HTTP error: ${response.status}`;
      try {
        if (responseBody && responseBody.message) {
          message = responseBody.message;
        }
      } catch (e) {
        // Failed to parse error message from response
      }

      const { status } = response;
      if (responseBody) {
        message = responseBody.error || responseBody.details || message;
      }
      switch (status) {
        case 401: {
          const error = new CustomError(`${this.errorMessage}: Unauthorized`, String(status));
          throw error;
        }
        default: {
          const error = new CustomError(message, String(status));
          throw error;
        }
      }
    }
    return responseBody;
  }
}

export default FetchApiService;

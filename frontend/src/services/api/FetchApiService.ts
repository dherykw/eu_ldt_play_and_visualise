// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { IApiService, GetAllParams, CustomError, HttpMethod, RequestOptions } from './IApiService';

class FetchApiService implements IApiService {
  baseURL: string;

  private readonly errorMessage: string = 'An error occurred';

  constructor(baseURL: string) {
    this.baseURL = baseURL.endsWith('/') ? baseURL.slice(0, -1) : baseURL;
  }

  async getAll<T>(resourceName: string, params?: GetAllParams): Promise<T[]> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = new URL(`${this.baseURL}/${cleanedResourceName}`);
    if (params) {
      // Handle filters specifically
      if (params.filters) {
        url.searchParams.append('filters', JSON.stringify(params.filters));
      }

      // Handle all other parameters
      Object.keys(params).forEach((key) => {
        if (key !== 'filters') {
          const value = params[key as keyof typeof params];
          url.searchParams.append(
            key,
            typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value),
          );
        }
      });
    }
    const response = await fetch(url.toString(), { credentials: 'include' });
    const responseBody = await this.handleResponse<T[]>(response);
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  async create<T, R>(resourceName: string, data: T): Promise<R> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = `${this.baseURL}/${cleanedResourceName}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });
    const responseBody = await this.handleResponse<R>(response);
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  async update<T, R>(resourceName: string, id: string, data: T): Promise<R> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = `${this.baseURL}/${cleanedResourceName}/${id}`;
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });
    const responseBody = await this.handleResponse<R>(response);
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  async delete(resourceName: string, id: string): Promise<void> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = `${this.baseURL}/${cleanedResourceName}/${id}`;
    const response = await fetch(url, {
      method: 'DELETE',
      credentials: 'include',
    });
    await this.handleResponse<void>(response);
  }

  async request<T>(resourceName: string, method: HttpMethod, options?: RequestOptions): Promise<T> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = `${this.baseURL}/${cleanedResourceName}`;

    const { headers: initialHeaders, ...fetchOptions } = options ?? {};

    const headers = new Headers(initialHeaders);

    if (fetchOptions.body && (!options?.responseFormat || options?.responseFormat === 'json')) {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
    }
    const response = await fetch(url, {
      method,
      credentials: 'include',
      ...fetchOptions,
      headers,
    });
    const responseBody = await this.handleResponse<T>(response, options?.responseFormat);
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  public async handleResponse<R>(
    response: Response,
    responseFormat: 'json' | 'blob' | 'text' = 'json',
  ): Promise<R | undefined> {
    if (response.status === 204) {
      return undefined; // No content to parse for 204 No Content
    }

    let responseBody;
    try {
      switch (responseFormat) {
        case 'blob':
          responseBody = await response.blob();
          break;
        case 'text':
          responseBody = await response.text();
          break;
        case 'json':
        default:
          responseBody = await response.json();
      }
    } catch {
      // If response is not JSON, or empty, and not 204, it's an error
      if (response.ok) {
        return undefined; // Successfully handled non-JSON response for OK status
      }
      throw new CustomError('Failed to parse response as JSON', 'JSON_PARSE_ERROR');
    }

    if (!response.ok) {
      let message = `${this.errorMessage}: HTTP error: ${response.status}`;
      try {
        if (responseBody?.message) {
          message = responseBody.message;
        }
      } catch {
        // Failed to parse error message from response
      }

      const { status } = response;
      if (responseBody) {
        message = responseBody?.error ?? responseBody?.details ?? message; // use nullish coalescing
      }
      if (status === 401) {
        const error = new CustomError(`${this.errorMessage}: Unauthorized`, String(status));
        throw error;
      } else {
        const error = new CustomError(message, String(status));
        throw error;
      }
    }
    return responseBody;
  }

  subscribeToSse(
    resourceName: string,
    onMessage: (event: MessageEvent) => void,
    onError: (event: Event) => void,
    onOpen?: (event: Event) => void,
  ): EventSource {
    const eventSource = new EventSource(
      `${this.baseURL}/${resourceName.startsWith('/') ? resourceName.slice(1) : resourceName}`,
      {
        withCredentials: true,
      },
    );

    eventSource.onmessage = onMessage;
    eventSource.onerror = onError;
    if (onOpen) {
      eventSource.onopen = onOpen;
    }

    return eventSource;
  }
}

export default FetchApiService;

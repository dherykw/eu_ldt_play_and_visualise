// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { redirectToLogin } from '../auth.service';
import {
  CustomError,
  ErrorCategory,
  GetAllParams,
  HttpMethod,
  IApiService,
  PaginatedResponse,
  RequestOptions,
} from './IApiService';

function categorizeError(statusCode: string, isNetworkError: boolean): ErrorCategory {
  if (isNetworkError) return 'network';
  if (statusCode === '400') return 'client';
  if (statusCode.startsWith('5')) return 'server';
  return 'other';
}

class FetchApiService implements IApiService {
  baseURL: string;

  private readonly errorMessage: string = 'An error occurred';

  constructor(baseURL: string) {
    this.baseURL = baseURL.endsWith('/') ? baseURL.slice(0, -1) : baseURL;
  }

  async getAll<T>(
    resourceName: string,
    params?: GetAllParams,
  ): Promise<T[] | PaginatedResponse<T>> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = new URL(`${this.baseURL}/${cleanedResourceName}`);
    if (params) {
      if (params.filters) {
        url.searchParams.append('filters', JSON.stringify(params.filters));
      }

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

    let response: Response;
    try {
      response = await fetch(url.toString(), { credentials: 'include' });
    } catch {
      throw new CustomError('Network error', 'NETWORK_ERROR', 'network');
    }

    const responseBody = await this.handleResponse<T[] | PaginatedResponse<T>>(response);
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  async create<T, R>(resourceName: string, data: T): Promise<R> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = `${this.baseURL}/${cleanedResourceName}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        credentials: 'include',
      });
    } catch {
      throw new CustomError('Network error', 'NETWORK_ERROR', 'network');
    }

    const responseBody = await this.handleResponse<R>(response);
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  async update<T, R>(resourceName: string, id: string, data: T): Promise<R> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = `${this.baseURL}/${cleanedResourceName}/${id}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        credentials: 'include',
      });
    } catch {
      throw new CustomError('Network error', 'NETWORK_ERROR', 'network');
    }

    const responseBody = await this.handleResponse<R>(response);
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  async delete(resourceName: string, id: string): Promise<void> {
    const cleanedResourceName = resourceName.startsWith('/') ? resourceName.slice(1) : resourceName;
    const url = `${this.baseURL}/${cleanedResourceName}/${id}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'DELETE',
        credentials: 'include',
      });
    } catch {
      throw new CustomError('Network error', 'NETWORK_ERROR', 'network');
    }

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

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        credentials: 'include',
        ...fetchOptions,
        headers,
      });
    } catch {
      throw new CustomError('Network error', 'NETWORK_ERROR', 'network');
    }

    const skipRedirectOn401 =
      cleanedResourceName.includes('auth/refresh-token') || cleanedResourceName.includes('getUser');
    const responseBody = await this.handleResponse<T>(
      response,
      options?.responseFormat,
      skipRedirectOn401,
    );
    if (responseBody === undefined) {
      throw new CustomError('Expected response body but received none', 'NO_CONTENT_ERROR');
    }
    return responseBody;
  }

  public async handleResponse<R>(
    response: Response,
    responseFormat: 'json' | 'blob' | 'text' = 'json',
    skipRedirectOn401: boolean = false,
  ): Promise<R | undefined> {
    if (response.status === 204) {
      return undefined;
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
      if (response.ok) {
        return undefined;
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
        message = responseBody?.error ?? responseBody?.details ?? message;
      }
      if (status === 401 && !skipRedirectOn401) {
        redirectToLogin(this.baseURL);
      }
      const category = categorizeError(String(status), false);
      const error = new CustomError(message, String(status), category);
      throw error;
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

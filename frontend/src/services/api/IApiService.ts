// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { IFilter } from '../../config/interfaces';

export interface GetAllParams {
  filters?: IFilter[];
  [key: string]: string | number | boolean | IFilter[] | undefined;
}

export type ErrorCategory = 'network' | 'client' | 'server' | 'other';

export interface ErrorType {
  code: string;
  message: string;
  category: ErrorCategory;
}

export interface RequestOptions extends RequestInit {
  responseFormat?: 'json' | 'blob' | 'text';
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

export class CustomError extends Error implements ErrorType {
  code: string;

  message: string;

  category: ErrorCategory;

  constructor(message: string, code: string, category: ErrorCategory = 'other') {
    super(message);
    this.code = code;
    this.message = message;
    this.category = category;
  }
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface IApiService {
  getAll<T>(resourceName: string, params?: GetAllParams): Promise<T[] | PaginatedResponse<T>>;
  create<T, R>(resourceName: string, data: T): Promise<R>;
  update<T, R>(resourceName: string, id: string, data: T): Promise<R>;
  delete(resourceName: string, id: string): Promise<void>;
  request<T>(resourceName: string, method: HttpMethod, options?: RequestOptions): Promise<T>;

  subscribeToSse(
    resourceName: string,
    onMessage: (event: MessageEvent) => void,
    onError: (event: Event) => void,
    onOpen?: (event: Event) => void,
  ): EventSource;
}

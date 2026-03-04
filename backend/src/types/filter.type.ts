// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { RouteGenericInterface } from 'fastify';

export interface FilterParams {
  field: string;
  op: string;
  value: string;
}

export interface FilterRoute extends RouteGenericInterface {
  Querystring: {
    filters?: string;
    page?: string;
    pageSize?: string;
    select?: string;
  };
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

export interface SelectResponse {
  id: string;
  name: string;
}

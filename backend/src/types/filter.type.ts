// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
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
  };
}

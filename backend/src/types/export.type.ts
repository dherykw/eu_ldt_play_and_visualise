// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { RouteGenericInterface } from 'fastify';

export interface ExportParams {
  format: string;
  width: number;
  height: number;
  legend: boolean;
  layers: string[];
}

export interface ExportRoute extends RouteGenericInterface {
  Params: {
    mapId: string;
  };
  Querystring: {
    exportData?: string;
    layers?: string;
  };
}

export interface PublishRoute extends RouteGenericInterface {
  Params: {
    mapId: string;
  };
  Querystring: {
    exportData?: string;
  };
  Body: {
    name: string;
    description: string;
    categories: string;
    licence: string;
    price?: number;
  };
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { RouteGenericInterface } from 'fastify';

export interface PublishBody {
  name: string;
  description: string;
  categories: string;
  licence: string;
  price?: number;
}

export interface PublishMapRoute extends RouteGenericInterface {
  Params: {
    mapId: string;
  };
  Querystring: {
    exportData?: string;
  };
  Body: PublishBody;
}

export interface PublishPlotRoute extends RouteGenericInterface {
  Params: {
    plotId: string;
  };
  Querystring: {
    exportData?: string;
  };
  Body: PublishBody;
}

export interface PublishInstanceRoute extends RouteGenericInterface {
  Params: {
    instanceId: string;
  };
  Body: PublishBody;
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { RouteGenericInterface } from 'fastify';

export enum DataLayerType {
  BASE = 'BASE',
  STATIC = 'STATIC',
  SCHEDULED = 'SCHEDULED',
  REAL_TIME = 'REAL_TIME',
}

export enum DataLayerDataType {
  GEO = 'geo',
  BASE = 'base',
  PLOT = 'plot',
}

export interface DataLayerConfiguration {
  [key: string]: string;
}

export interface DataLayerBody {
  name: string;
  dataSource: string;
  type: DataLayerType;
  configuration: DataLayerConfiguration;
}

export interface DataLayerParams {
  dataLayerId: string;
}

export interface DataLayerRoute extends RouteGenericInterface {
  Body: DataLayerBody;
  Params: DataLayerParams;
  Querystring: { type?: DataLayerDataType };
}

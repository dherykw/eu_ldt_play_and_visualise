// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { RouteGenericInterface } from 'fastify';

export interface MunicipalityBody {
  name: string;
  region: string;
  geographicalBoundary: {
    minLatitude: number;
    minLongitude: number;
    maxLatitude: number;
    maxLongitude: number;
  };
}

export interface MunicipalityParams {
  id: string;
}

export interface MunicipalityRoute extends RouteGenericInterface {
  Body: MunicipalityBody;
  Params: MunicipalityParams;
}

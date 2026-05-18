// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { Map } from '@models/map.model';
import { RouteGenericInterface } from 'fastify';

export enum MapScope {
  PRIVATE = 'PRIVATE',
  RESTRICTED = 'RESTRICTED',
  PUBLIC = 'PUBLIC',
}

export interface Configuration {
  key: string;
  [key: string]: string;
}

export interface MapLayersPlots {
  id: string;
  layerId?: string;
  configuration: Configuration;
}

export interface MapBody {
  name: string;
  scope: MapScope;
  description: string;
  style_url: string;
  layers: MapLayersPlots[];
  plots: MapLayersPlots[];
  municipalities: string[];
  restricted_read?: string[];
  restricted_write?: string[];
}

export interface MapParams {
  mapId: string;
  layerId?: string;
}

export interface MapRoute extends RouteGenericInterface {
  Body: MapBody;
  Params: MapParams;
}

export interface DataLayePlotMap {
  id: string;
  name: string;
  configuration: Configuration;
}

export interface MapWithDataLayerPlot extends Map {
  DataLayers: DataLayePlotMap;
  Plots: DataLayePlotMap;
}

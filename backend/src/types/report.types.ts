// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Map } from '@models/map.model.js';
import { DataLayerConfiguration } from './dataLayer.types.js';
import { MapScope } from './map.types.js';

export interface BaseReportData {
  name: string;
  description: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
  next_run?: Date | null;
}

export interface ReportBody extends BaseReportData {}

export interface ReportCreationData extends BaseReportData {
  map_id: string;
  owner_id: string;
  next_run?: Date | null;
}

export interface ReportResponseData extends BaseReportData {
  id: string;
  map_id: string;
  owner: string;
  instances: number;
  next_run: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReportWithMapResponse extends ReportResponseData {
  map: MapResponseData;
}

export interface MapDatalayerData {
  map_id: string;
  datalayer_id: string;
  key: string;
  configuration: DataLayerConfiguration;
}

export interface MapPlotData {
  map_id: string;
  plot_id: string;
  configuration: DataLayerConfiguration;
}

export interface MapResponseData extends Partial<Map> {
  layers: MapDatalayerData[];
  plots: MapPlotData[];
}

export interface ReportWithMapAndDataResponse {
  report: ReportCreationData;
  map: any;
  mapDatalayers: MapDatalayerData[];
  mapPlots: MapPlotData[];
}

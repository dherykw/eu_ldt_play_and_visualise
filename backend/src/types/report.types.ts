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
  restricted_read?: string[];
  restricted_write?: string[];
}

export interface ReportBody extends BaseReportData {}

export interface ReportCreationData extends BaseReportData {
  map_id: string;
  owner_id: string;
  next_run?: Date | null;
  restricted_read?: string[];
  restricted_write?: string[];
}

export interface ReportResponseData extends BaseReportData {
  id: string;
  map_id: string;
  owner: string;
  instances: number;
  next_run: Date | null;
  createdAt: Date;
  updatedAt: Date;
  restricted_read?: string[];
  restricted_write?: string[];
  map?: MapResponseData;
  actions?: {
    readOnly: boolean;
  };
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
  name?: string;
  scope?: MapScope;
  map_image?: string;
  layers?: Array<{ layerId: string; configuration: DataLayerConfiguration }>;
  plots?: Array<{ id: string; configuration: DataLayerConfiguration }>;
  isOwner?: boolean;
}

export interface ReportWithMapAndDataResponse {
  report: ReportCreationData;
  map: any;
  mapDatalayers: MapDatalayerData[];
  mapPlots: MapPlotData[];
}

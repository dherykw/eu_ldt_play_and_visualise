// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Map } from '@models/map.model.js';
import { MapScope } from './map.types.js';

export interface BaseReportData {
  name: string;
  description: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}

export interface ReportBody extends BaseReportData {}

export interface ReportCreationData extends BaseReportData {
  map_id: string;
  owner_id: string;
}

export interface ReportResponseData extends BaseReportData {
  id: string;
  owner: string;
  instances: number;
}

export interface ReportWithMapResponse extends ReportResponseData {
  map: Map;
}

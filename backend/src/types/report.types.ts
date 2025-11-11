// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Map } from '@models/map.model.js';
import { MapScope } from './map.types.js';

export interface ReportBody {
  name: string;
  description: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}

export interface ReportCreationData {
  name: string;
  description: string;
  map_id: string;
  owner_id: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}

export interface ReportResponseData {
  id: string;
  name: string;
  description: string;
  owner: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}

export interface ReportWithMapResponse extends ReportResponseData {
  map: Map;
}

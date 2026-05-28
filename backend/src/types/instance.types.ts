// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DocumentResponse } from './document.types.js';
import { MapScope } from './map.types.js';

export interface InstanceCreationData {
  report_id: string;
}

export interface InstanceResponse {
  id: string;
  created_at: Date;
  report_id: string;
}

export interface ReportData {
  id: string;
  name: string;
  owner_id: string;
  scope: MapScope;
  map_id: string;
  restricted_read?: string[];
  restricted_write?: string[];
  map?: {
    name: string;
  };
}

export interface ReportInstance extends InstanceResponse {
  report?: ReportData;
  document?: DocumentResponse;
}

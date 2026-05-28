// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */

export interface ReportData {
  id: string;
  name: string;
  owner_id: string;
  scope: string;
  map_id: string;
  map?: {
    name: string;
  };
}

export interface InstanceModel {
  id: string;
  created_at: Date;
  report_id: string;
  report?: ReportData;
  report_name?: string;
  map_name?: string;
  actions?: {
    canPublish: boolean;
  };
}

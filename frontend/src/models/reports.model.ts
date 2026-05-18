// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */

export type ReportScope = 'PRIVATE' | 'RESTRICTED' | 'PUBLIC';

export interface ReportSchedule {
  freqType: 'ONE_TIME' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
  startDate: string | null;
  endDate: string | null;
  time: string | null;
  daysOfWeek: string[];
  monthDay: string;
  monthlyStrategy: 'SKIP' | 'LAST_DAY';
}

export interface LayerItem {
  id: string;
  name: string;
}

export interface ReportActions {
  readOnly: boolean;
}

export interface ReportsModel {
  id: string;
  name: string;
  description: string;
  map_id: string;
  owner_id: string;
  scope: ReportScope;
  restricted_read?: string[];
  restricted_write?: string[];
  layers: string[];
  plots: string[];
  frecuency: string;
  instances?: number;
  createdAt?: Date;
  updatedAt?: Date;
  owner?: string;
  map?: {
    name: string;
    scope: ReportScope;
    isOwner?: boolean;
    map_image?: string;
    layers?: Array<{
      layerId: string;
      configuration: {
        name: string;
      };
    }>;
    plots?: Array<{
      id: string;
      configuration: {
        name: string;
      };
    }>;
  };
  actions?: ReportActions;
}

export interface ReportsFormData {
  name: string;
  description: string;
  scope: ReportScope;
  restricted_read?: string[];
  restricted_write?: string[];
  layers: string[];
  plots: string[];
  frecuency: ReportSchedule;
  updatedAt?: Date;
}

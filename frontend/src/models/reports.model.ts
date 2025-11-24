// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */

export interface ReportSchedule {
  startDate: string | null;
  endDate: string | null;
  time: string | null;
  daysOfWeek: string[];
  monthDay: number | string;
  monthlyStrategy: 'SKIP' | 'LAST_DAY';
}

export interface LayerItem {
  id: string;
  name: string;
  [key: string]: unknown;
}

export interface RawMapLayer {
  id: string;
  name?: string;
  configuration?: {
    name?: string;
  };
}

export interface RawMapPlot {
  id: string;
  configuration?: {
    name?: string;
  };
}

export interface ReportsModel {
  id: string;
  name: string;
  description: string;
  map_id: string;
  owner_id: string;
  scope: 'PRIVATE' | 'RESTRICTED' | 'PUBLIC';
  layers: string[];
  plots: string[];
  frecuency: string;
  instances?: number;
  createdAt?: Date;
  updatedAt?: Date;
  owner?: string;
}

export interface ReportsFormData {
  name: string;
  description: string;
  scope: 'PRIVATE' | 'RESTRICTED' | 'PUBLIC';
  layers: string[];
  plots: string[];
  frecuency: string;
  schedule: ReportSchedule;
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
export interface ConfigurationModel {
  [key: string]: string;
}

export type AssociationType = 'ELEMENT' | 'LAYER' | 'SCENARIO';

export type PlotType =
  | 'BAR_DIAGRAM'
  | 'PIE_CHART'
  | 'HISTOGRAM'
  | 'SCATTERPLOT'
  | 'TIME_SERIES_PLOT';

export interface PlotsModel {
  id: string;
  name: string;
  owner?: string;
  associationType: AssociationType;
  plotType: PlotType;
  configuration: ConfigurationModel;
}

export interface PlotsForm {
  name: string;
  owner?: string;
  associationType: AssociationType;
  plotType: PlotType;
  configuration: ConfigurationModel;
}

export interface PlotsFilters {
  name?: string;
}

export interface PlotsFormData {
  name: string;
  associationType: AssociationType;
  plotType: PlotType;
  configuration: ConfigurationModel;
}

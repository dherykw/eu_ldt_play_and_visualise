export interface ConfigurationModel {
  [key: string]: unknown;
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

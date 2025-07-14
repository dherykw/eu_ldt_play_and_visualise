// {
//  "name": "string",
//  "associationType": "ELEMENT" | "LAYER" | "SCENARIO",
//  "plotType": "BAR_DIAGRAM" | "PIE_CHART" | "HISTOGRAM" |
// "SCATTERPLOT" | "TIME_SERIES_PLOT",
//  "owner": "UUID",
//  "configuration": {
//  "key": "value",
//  "key": "value",
//  "key": "value",
//  "key": "value"
//  }
// }

import { RouteGenericInterface } from 'fastify';

export enum PlotAssociationType {
  ELEMENT = 'ELEMENT',
  LAYER = 'LAYER',
  SCENARIO = 'SCENARIO',
}

export enum PlotType {
  BAR_DIAGRAM = 'BAR_DIAGRAM',
  PIE_CHART = 'PIE_CHART',
  HISTOGRAM = 'HISTOGRAM',
  SCATTERPLOT = 'SCATTERPLOT',
  TIME_SERIES_PLOT = 'TIME_SERIES_PLOT',
}
export interface PlotConfiguration {
  [key: string]: string;
}

export interface PlotBody {
  name: string;
  associationType: PlotAssociationType;
  plotType: PlotType;
  configuration: PlotConfiguration;
}

export interface PlotParams {
  plotId: string;
  dataLayerId: string;
}

export interface PlotRoute extends RouteGenericInterface {
  Body: PlotBody;
  Params: PlotParams;
}

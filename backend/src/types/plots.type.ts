// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { RouteGenericInterface } from 'fastify';

export enum PlotAssociationType {
  ELEMENT = 'ELEMENT',
  LAYER = 'LAYER',
  SCENARIO = 'SCENARIO',
}

export interface PlotDataFileExport {
  data: string;
  mimeType: string;
  fileName: string;
}

export enum ExportFormat {
  CSV = 'csv',
  JSON = 'json',
  XML = 'xml',
}

export enum ExportImageFormat {
  PNG = 'png',
  JPEG = 'jpeg',
  SVG = 'svg',
}

export enum PlotType {
  BAR_DIAGRAM = 'BAR_DIAGRAM',
  PIE_CHART = 'PIE_CHART',
  HISTOGRAM = 'HISTOGRAM',
  SCATTERPLOT = 'SCATTERPLOT',
  TIME_SERIES_PLOT = 'TIME_SERIES_PLOT',
}
export interface PlotConfiguration {
  [key: string]: unknown;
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
  plotName?: string;
}

export interface PlotRoute extends RouteGenericInterface {
  Body: PlotBody;
  Params: PlotParams;
}

export interface PlotListRoute extends RouteGenericInterface {
  Params: PlotParams;
  Querystring: {
    filters?: string;
  };
}

export interface PlotExportRoute extends RouteGenericInterface {
  Params: {
    plotId: string;
    dataLayerId: string;
  };
  Querystring: {
    format?: 'csv' | 'json' | 'xml';
  };
}

export interface PlotImageExportRoute extends RouteGenericInterface {
  Params: {
    plotId: string;
    dataLayerId: string;
  };
  Querystring: {
    format?: 'png' | 'jpeg' | 'svg';
  };
}

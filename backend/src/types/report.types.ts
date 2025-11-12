// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { RouteGenericInterface } from 'fastify';
import { Map } from '@models/map.model.js';
import { MapScope } from './map.types.js';

export enum FrecuencyType {
  ONE_TIME = 'ONE_TIME',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  CUSTOM = 'CUSTOM',
}

export interface Configuration {
  key: string;
  [key: string]: string;
}

export interface ReportLayer {
  id: string;
  configuration: Configuration;
}

export interface ReportPlot {
  id: string;
  configuration: Configuration;
}

export interface ReportBody {
  name: string;
  description: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}

export interface ReportParams {
  mapId: string;
}

export interface ReportDetailParams extends ReportParams {
  reportId: string;
}

export interface ReportRoute extends RouteGenericInterface {
  Body: ReportBody;
  Params: ReportParams;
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

export interface ReportResponse extends ReportResponseData {}

export interface CreateReportSuccessResponse extends ReportResponseData {}

export interface ReportListResponse extends ReportResponseData {}

export interface ReportWithMapResponse extends ReportResponseData {
  map: Map;
}

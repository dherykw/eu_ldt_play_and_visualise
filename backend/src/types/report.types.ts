import { RouteGenericInterface } from 'fastify';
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
  layers: ReportLayer[];
  plots: ReportPlot[];
  frecuency: string;
}

export interface ReportResponse extends ReportResponseData {}

export interface CreateReportSuccessResponse extends ReportResponseData {}

export interface ReportListResponse extends ReportResponseData {}

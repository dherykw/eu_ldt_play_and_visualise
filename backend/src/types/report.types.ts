import { RouteGenericInterface } from 'fastify';

export interface ReportInstance {
  id: string;
  timestamp: string;
  file: string;
}

export interface ReportConfiguration {
  [key: string]: any;
}

export interface ReportBody {
  name: string;
  description: string;
  owner: string;
  recurrence: string;
  template: string;
  content?: object;
  configuration?: ReportConfiguration;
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
  recurrence: string;
  template: string;
  content?: object;
  configuration?: ReportConfiguration;
}

export interface ReportResponseData {
  id: string;
  name: string;
  description: string;
  owner: string;
  map: string;
  recurrence: string;
  template: string;
  instances: ReportInstance[];
}

export interface ReportResponse extends ReportResponseData {}

export interface CreateReportSuccessResponse extends ReportResponseData {}

export interface ReportListResponse extends ReportResponseData {}

import { RouteGenericInterface } from 'fastify';

export interface ReportInstance {
  id: string;
  timestamp: string;
  file: string;
}

export interface ReportResponse {
  id: string;
  name: string;
  description: string;
  owner: string;
  map: string;
  recurrence: string;
  template: string;
  instances: ReportInstance[];
}

export interface ReportBody {
  name: string;
  description: string;
  owner: string;
  recurrence: string;
  template: string;
  content?: object;
  configuration?: object;
}

export interface ReportParams {
  mapId: string;
}

export interface ReportDetailParams {
  mapId: string;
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
  configuration?: object;
}

export interface CreateReportSuccessResponse {
  id: string;
  name: string;
  description: string;
  owner: string;
  map: string;
  recurrence: string;
  template: string;
  instances: ReportInstance[];
}

export interface ReportListResponse {
  id: string;
  name: string;
  description: string;
  owner: string;
  map: string;
  recurrence: string;
  template: string;
  instances: ReportInstance[];
}

export interface ReportListQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

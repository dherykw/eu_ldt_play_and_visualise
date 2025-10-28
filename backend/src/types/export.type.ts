import { RouteGenericInterface } from 'fastify';

export interface ExportParams {
  format: string;
  width: number;
  height: number;
  legend: boolean;
}

export interface ExportRoute extends RouteGenericInterface {
  Params: {
    mapId: string;
  };
  Querystring: {
    exportData?: string;
  };
}

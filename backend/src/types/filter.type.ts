import { RouteGenericInterface } from 'fastify';

export interface FilterParams {
  field: string;
  op: string;
  value: string;
}

export interface FilterRoute extends RouteGenericInterface {
  Querystring: {
    filters?: string;
  };
}

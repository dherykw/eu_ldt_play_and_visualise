import { RouteGenericInterface } from 'fastify';
import { DataLayerScope } from './dataLayerScope.type';

export enum DataLayerType {
  BASE = 'BASE',
  STATIC = 'STATIC',
  SCHEDULED = 'SCHEDULED',
  SCENARIO = 'SCENARIO',
  REAL_TIME = 'REAL_TIME',
}

export enum DataLayerDataType {
  GEO = 'geo',
  BASE = 'base',
}

export interface DataLayerConfiguration {
  [key: string]: string;
}

export interface DataLayerBody {
  name: string;
  dataSource: string;
  scope: DataLayerScope;
  type: DataLayerType;
  configuration: DataLayerConfiguration;
}

export interface DataLayerParams {
  dataLayerId: string;
}

export interface DataLayerRoute extends RouteGenericInterface {
  Body: DataLayerBody;
  Params: DataLayerParams;
  Querystring: { type?: DataLayerDataType };
}

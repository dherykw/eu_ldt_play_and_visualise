import { RouteGenericInterface } from 'fastify';

export enum SourceType {
  EU_LDT_DATA_PLATFORM = 'EU_LDT_DATA_PLATFORM',
  EU_LDT_USE_CASES_SCENARIOS = 'EU_LDT_USE_CASES_&_SCENARIOS',
  EXTERNAL = 'EXTERNAL',
}

export enum SecurityType {
  EU_LDT_IDENTITY_MANAGEMENT = 'EU_LDT_IDENTITY_MANAGEMENT',
  EXTERNAL_OAUTH2 = 'EXTERNAL_OAUTH2',
  OTHER = 'OTHER',
}

export interface SourceConfiguration {
  type: SourceType;
  url: string;
  headers?: object;
}

export interface SecurityConfiguration {
  type: SecurityType;
  authServer?: string;
  clientId?: string;
  clientSecret?: string;
  headers?: object;
}

export interface DataSourceBody {
  name: string;
  sourceConfiguration: SourceConfiguration;
  securityConfiguration: SecurityConfiguration;
  municipalities?: string[];
  dataLayers?: string[];
}

export interface DataSourceParams {
  dataSourceId: string;
  name?: string;
}

export interface DataSourceRoute extends RouteGenericInterface {
  Body: DataSourceBody;
  Params: DataSourceParams;
}

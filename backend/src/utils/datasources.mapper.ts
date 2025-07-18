import { SecurityType, SourceType } from '../types/dataSource.types';

export interface DataSourceResponse {
  id: string;
  name: string;
  sourceConfiguration: {
    type: SourceType;
    url: string;
    headers?: object;
  };
  securityConfiguration: {
    type: SecurityType;
    authServer: string;
    clientId: string;
    clientSecret: string;
    headers?: object;
  };
  municipalities: any;
  dataLayers: any;
}

export interface DataSourceTechnicianResponse {
  id: string;
  name: string;
}

export function toDataSourceResponse(
  dataSource: any,
  sourceConfig: any,
  securityConfig: any
): DataSourceResponse {
  return {
    id: dataSource.dataValues.id,
    name: dataSource.dataValues.name,
    sourceConfiguration: {
      type: sourceConfig?.source_type_id as SourceType,
      url: sourceConfig?.url ?? '',
      headers: sourceConfig?.headers ?? [],
    },
    securityConfiguration: {
      type: securityConfig?.security_type_id as SecurityType,
      authServer: securityConfig?.auth_server ?? '',
      clientId: securityConfig?.client_id ?? '',
      clientSecret: securityConfig?.client_secret ?? '',
      headers: securityConfig?.headers ?? [],
    },
    municipalities: dataSource.dataValues.Municipalities || [],
    dataLayers: dataSource.dataValues.DataLayers || [],
  };
}

export function toDataSourceTechnicianResponse(
  dataSource: any
): DataSourceTechnicianResponse {
  return {
    id: dataSource.dataValues.id,
    name: dataSource.dataValues.name,
  };
}

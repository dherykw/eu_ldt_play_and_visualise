// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { SecurityType, SourceType } from '../types/dataSource.types.js';

export interface DataSourceResponse {
  id: string;
  name: string;
  attribution?: string;
  sourceConfiguration: {
    type: SourceType;
    url: string;
    headers?: object;
  };
  securityConfiguration: {
    type: SecurityType;
    authServer: string | null;
    clientId: string | null;
    clientSecret: string | null;
    headers?: object;
  };
  municipalities: any;
  dataLayers: any;
}

export interface DataSourceTechnicianResponse {
  id: string;
  name: string;
  attribution?: string;
}

export function toDataSourceResponse(
  dataSource: any,
  sourceConfig: any,
  securityConfig: any
): DataSourceResponse {
  return {
    id: dataSource.dataValues.id,
    name: dataSource.dataValues.name,
    attribution: dataSource.dataValues.attribution,
    sourceConfiguration: {
      type: sourceConfig?.source_type_id as SourceType,
      url: sourceConfig?.url ?? '',
      headers: sourceConfig?.headers ?? [],
    },
    securityConfiguration: {
      type: securityConfig?.security_type_id as SecurityType,
      authServer:
        securityConfig?.security_type_id === SecurityType.EXTERNAL_OAUTH2
          ? (securityConfig?.auth_server ?? null)
          : null,
      clientId:
        securityConfig?.security_type_id === SecurityType.EXTERNAL_OAUTH2
          ? (securityConfig?.client_id ?? null)
          : null,
      clientSecret:
        securityConfig?.security_type_id === SecurityType.EXTERNAL_OAUTH2
          ? (securityConfig?.client_secret ?? null)
          : null,
      headers: securityConfig?.headers ?? [],
    },
    municipalities: dataSource.dataValues.Municipalities ?? [],
    dataLayers: dataSource.dataValues.DataLayers ?? [],
  };
}

export function toDataSourceTechnicianResponse(
  dataSource: any
): DataSourceTechnicianResponse {
  return {
    id: dataSource.dataValues.id,
    name: dataSource.dataValues.name,
    attribution: dataSource.dataValues.attribution,
  };
}

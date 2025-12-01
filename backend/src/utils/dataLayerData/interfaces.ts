// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { SourceConfiguration } from '@models/sourceConfiguration.model.js';
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';

export interface DataLayerWithAssociations extends DataLayer {
  datasource: DataSource & {
    SourceConfiguration: SourceConfiguration;
    SecurityConfiguration: SecurityConfiguration;
  };
}

export interface GetDataFromAPIResult {
  body: ArrayBuffer | null;
  headers: Record<string, string>;
  errors: string[];
}

export interface GetAPIAuthInfoResult {
  headers: Record<string, string>;
  errors: string[];
}

export interface GetDataFromDBResult {
  dataLayer: DataLayerWithAssociations | null;
  error: Error | null;
}

export type IGetDataFromDB = (
  dataLayerId: string
) => Promise<GetDataFromDBResult>;

export type IGetAPIAuthInfo = (
  securityConfig: SecurityConfiguration
) => Promise<GetAPIAuthInfoResult>;

export type IGetDataFromAPI = (
  url: string,
  headers: Record<string, string>,
  timeout?: number
) => Promise<GetDataFromAPIResult>;

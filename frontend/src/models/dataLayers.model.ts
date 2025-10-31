// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
export interface ConfigurationModel {
  [key: string]: string;
}

export type DataLayerType = 'BASE' | 'STATIC' | 'SCHEDULED' | 'REAL_TIME';

export interface MunicipalityModel {
  id: string;
  name: string;
}

export interface DataSourceModel {
  id: string;
  name: string;
}

export interface DataLayerModel {
  id: string;
  name: string;
  owner: string; // UUID
  dataSource: DataSourceModel;
  type: DataLayerType;
  configuration: ConfigurationModel;
}

export interface DataLayersFormData {
  id?: string;
  name: string;
  owner: string; // UUID
  dataSource: string; // UUID
  type: DataLayerType;
  configuration: ConfigurationModel;
}

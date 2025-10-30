// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import {
  DataLayerConfiguration,
  DataLayerType,
} from '../types/dataLayer.types';

export interface DataSourceMunicipalityType {
  id: string;
  name: string;
}

export interface DataLayerResponse {
  id: string;
  name: string;
  owner: string;
  dataSource: DataSourceMunicipalityType;
  type: DataLayerType;
  configuration: DataLayerConfiguration;
}

export function toDataLayerResponse(
  dataLayer: any,
  datasource: any
): DataLayerResponse {
  return {
    id: dataLayer.dataValues.id,
    name: dataLayer.dataValues.name,
    owner: dataLayer.dataValues.owner_id,
    dataSource: {
      id: datasource.dataValues.id,
      name: datasource.dataValues.name,
    },
    type: dataLayer.dataValues.type,
    configuration: dataLayer.dataValues.configuration,
  };
}

import {
  DataLayerConfiguration,
  DataLayerType,
} from '../types/dataLayer.types';
import { DataLayerScopeType } from '../types/dataLayerScope.type';

export interface DataSourceMunicipalityType {
  id: string;
  name: string;
}

export interface ScopeType {
  type: DataLayerScopeType;
  municipality: DataSourceMunicipalityType;
}

export interface DataLayerResponse {
  id: string;
  name: string;
  owner: string;
  dataSource: DataSourceMunicipalityType;
  scope: ScopeType;
  type: DataLayerType;
  configuration: DataLayerConfiguration;
}

export function toDataLayerResponse(
  dataLayer: any,
  scope: any,
  datasource: any,
  municipality: any
): DataLayerResponse {
  return {
    id: dataLayer.dataValues.id,
    name: dataLayer.dataValues.name,
    owner: dataLayer.dataValues.owner_id,
    dataSource: {
      id: datasource.dataValues.id,
      name: datasource.dataValues.name,
    },
    scope: {
      type: scope.dataValues.scope_type,
      municipality: {
        id: municipality.dataValues.id,
        name: municipality.dataValues.name,
      },
    },
    type: dataLayer.dataValues.type,
    configuration: dataLayer.dataValues.configuration,
  };
}

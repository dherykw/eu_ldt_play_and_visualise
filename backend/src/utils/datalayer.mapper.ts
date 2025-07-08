import {
  DataLayerConfiguration,
  DataLayerType,
} from '../types/dataLayer.types';
import { DataLayerScope } from '../types/dataLayerScope.type';

export interface DataLayerResponse {
  id: string;
  name: string;
  owner: string;
  dataSource: string;
  scope: DataLayerScope;
  type: DataLayerType;
  configuration: DataLayerConfiguration;
}

export function toDataLayerResponse(
  dataLayer: any,
  scope: any
): DataLayerResponse {
  return {
    id: dataLayer.dataValues.id,
    name: dataLayer.dataValues.name,
    owner: dataLayer.dataValues.owner_id,
    dataSource: dataLayer.dataValues.datasource_id,
    scope: {
      type: scope.dataValues.scope_type,
      municipality: scope.dataValues.municipality_id,
    },
    type: dataLayer.dataValues.type,
    configuration: dataLayer.dataValues.configuration,
  };
}

export function toDataLayerListResponse(
  dataLayer: any,
  scope: any,
  datasource: any
): DataLayerResponse {
  return {
    id: dataLayer.dataValues.id,
    name: dataLayer.dataValues.name,
    owner: dataLayer.dataValues.owner_id,
    dataSource: datasource.dataValues.name,
    scope: {
      type: scope.dataValues.scope_type,
      municipality: scope.dataValues.municipality_id,
    },
    type: dataLayer.dataValues.type,
    configuration: dataLayer.dataValues.configuration,
  };
}

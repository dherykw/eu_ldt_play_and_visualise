import { DataLayer } from '@models/dataLayer.model';
import { DatalayerScope } from '@models/dataLayerScope.model';
import { DataSourceBody } from './dataSource.types';

export enum DataLayerScopeType {
  UNIVERSAL = 'UNIVERSAL',
  MUNICIPALITY = 'MUNICIPALITY',
  PRIVATE = 'PRIVATE',
}

export interface DataLayerScope {
  type: DataLayerScopeType;
  municipality: string;
}

export interface DataLayerWithScope extends DataLayer {
  scope: DatalayerScope;
  datasource: DataSourceBody;
}

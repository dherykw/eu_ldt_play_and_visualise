import { DataLayer } from '@models/dataLayer.model';
import { DatalayerScope } from '@models/dataLayerScope.model';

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
}

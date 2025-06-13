export enum DataLayerScopeType {
  UNIVERSAL = 'UNIVERSAL',
  MUNICIPALITY = 'MUNICIPALITY',
  PRIVATE = 'PRIVATE',
}

export interface DataLayerScope {
  type: DataLayerScopeType;
  municipality?: string;
}

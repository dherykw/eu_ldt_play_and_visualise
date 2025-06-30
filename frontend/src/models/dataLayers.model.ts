export interface ConfigurationModel {
  [key: string]: string;
}

export type DataLayerType = 'BASE' | 'STATIC' | 'SCHEDULED' | 'SCENARIO' | 'REAL_TIME';
export type ScopeType = 'UNIVERSAL' | 'MUNICIPALITY' | 'PRIVATE';

export interface ScopeModel {
  id?: string; // Optional for DataLayerModel, not present in form data
  type: ScopeType;
  municipality: string; // UUID
}

export interface DataLayerModel {
  id: string;
  name: string;
  owner: string; // UUID
  dataSource: string; // UUID
  scope: ScopeModel;
  type: DataLayerType;
  configuration: ConfigurationModel;
}

export interface DataLayersFormData {
  name: string;
  owner: string; // UUID
  dataSource: string; // UUID
  scope: {
    type: ScopeType;
    municipality: string; // UUID
  };
  type: DataLayerType;
  configuration: ConfigurationModel;
}

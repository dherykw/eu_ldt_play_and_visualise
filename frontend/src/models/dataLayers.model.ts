export interface ConfigurationModel {
  [key: string]: string;
}

export type DataLayerType = 'BASE' | 'STATIC' | 'SCHEDULED' | 'SCENARIO' | 'REAL_TIME';
export type ScopeType = 'UNIVERSAL' | 'MUNICIPALITY' | 'PRIVATE';

export interface MunicipalityModel {
  id: string;
  name: string;
}

export interface DataSourceModel {
  id: string;
  name: string;
}

export interface ScopeModel {
  id?: string; // Optional for DataLayerModel, not present in form data
  type: ScopeType;
  municipality: MunicipalityModel;
}

export interface DataLayerModel {
  id: string;
  name: string;
  owner: string; // UUID
  dataSource: DataSourceModel;
  scope: ScopeModel;
  type: DataLayerType;
  configuration: ConfigurationModel;
}

export interface DataLayersFormData {
  id: string;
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

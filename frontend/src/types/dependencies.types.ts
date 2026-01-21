export interface IDatasource {
  DataSource: IProcessedDataSource;
}

export interface IDataLayer {
  DataLayer: IProcessedDataLayer;
}

export interface IMapDependency {
  Map: IMap;
}

export interface IMapDependencies {
  Map: IMap;
}

export interface IPlotDependency {
  Plot: IPlot;
}

export interface IReportDependency {
  Report: IReport;
}

export interface IMunicipalityDependency {
  Municipality: IProcessedMunicipality;
}

export type DependencyResponse =
  | IDatasource
  | IDataLayer
  | IMapDependency
  | IPlotDependency
  | IReportDependency
  | IMunicipalityDependency;

export interface IProcessedDataSource {
  id: string;
  name: string;
  actions: string;
  created_at: string;
  updated_at: string;
  DataLayers?: IProcessedDataLayer[];
}

export interface IProcessedDataLayer {
  id: string;
  name: string;
  type: string;
  actions: string;
  created_at: string;
  updated_at: string;
  Maps?: IMap[];
  Plots?: IPlot[];
}

export interface IMap {
  id: string;
  name: string;
  style_url?: string;
  actions: string;
  created_at: string;
  updated_at: string;
  Reports?: IReport[];
  Plots?: IPlot[];
  Municipalities?: IMunicipality[];
}

export interface IPlot {
  id: string;
  name: string;
  plot_type?: string;
  actions: string;
  created_at?: string;
  updated_at?: string;
}

export interface IMunicipality {
  id: string;
  name: string;
  actions: string;
}

export interface IProcessedMunicipality {
  id: string;
  name: string;
  actions: string;
  created_at: string;
  updated_at: string;
  Maps?: IMapFromMunicipality[];
}

export interface IMapFromMunicipality {
  id: string;
  name: string;
  style_url?: string;
  actions: string;
  created_at: string;
  updated_at: string;
}

export interface IReport {
  id: string;
  name: string;
  actions: string;
  created_at: string;
  updated_at: string;
}

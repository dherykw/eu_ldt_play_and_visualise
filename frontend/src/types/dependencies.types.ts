export interface IDatasource {
  DataSource: IProcessedDataSource;
}

export interface IDataLayer {
  DataLayer: IProcessedDataLayer;
}

export interface IMapDependency {
  Map: IMap;
}

export interface IPlotDependency {
  Plot: IPlot;
}

export interface IReportDependency {
  Report: IReport;
}

export type DependencyResponse =
  | IDatasource
  | IDataLayer
  | IMapDependency
  | IPlotDependency
  | IReportDependency;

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
  actions: string;
  created_at: string;
  updated_at: string;
  Reports?: IReport[];
}

export interface IPlot {
  id: string;
  name: string;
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

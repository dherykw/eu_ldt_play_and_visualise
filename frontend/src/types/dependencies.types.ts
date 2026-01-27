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

export interface IMapLayerDependencies {
  hasDependencies: boolean;
  dependencies: {
    Layer: {
      key: string;
      datalayer_id: string;
      configuration: {
        key: string;
      };
      actions: string;
      Map: IMap;
    };
  };
}

export interface IMapPlotDependencies {
  hasDependencies: boolean;
  dependencies: {
    Plot: {
      id: string;
      name: string;
      plotType?: string;
      dataLayerId?: string;
      created_at: string;
      updated_at: string;
      actions: string;
      Map: IMap;
    };
  };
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
  | IPlotDependencies
  | IReportDependency
  | IMunicipalityDependency
  | IMapLayerDependencies
  | IMapPlotDependencies;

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

export interface IPlotDependencies {
  Plot: IProcessedPlot;
}

export interface IProcessedPlot extends IPlot {
  DataLayer?: IDataLayerInPlot;
  Maps?: IMapInPlot[];
}

export interface IDataLayerInPlot {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  actions: string;
}

export interface IMapInPlot extends IMap {
  Reports?: IReportInMap[];
}

export interface IReportInMap extends IReport {
  layers?: string[];
  plots?: string[];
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
  layers?: string[];
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataLayerAttributes } from '@models/dataLayer.model';
import { DataSourceAttributes } from '@models/dataSource.model';
import { MapAttributes } from '@models/map.model';
import { MapDatalayerAttributes } from '@models/mapDatalayer.model';
import { MunicipalityAttributes } from '@models/municipality.model';
import { PlotAttributes } from '@models/plot.model';
import { ReportAttributes } from '@models/report.model';

type MapBasic = Pick<
  MapAttributes,
  'id' | 'name' | 'style_url' | 'created_at' | 'updated_at'
>;

type ReportBasic = Pick<
  ReportAttributes,
  'id' | 'name' | 'layers' | 'plots' | 'created_at' | 'updated_at'
>;

type PlotBasic = Pick<
  PlotAttributes,
  'id' | 'name' | 'plot_type' | 'created_at' | 'updated_at'
>;

type MapDatalayerBasic = Pick<
  MapDatalayerAttributes,
  'key' | 'datalayer_id' | 'configuration'
>;

type DataLayerBasic = Pick<
  DataLayerAttributes,
  'id' | 'name' | 'datasource_id' | 'type' | 'created_at' | 'updated_at'
>;

type DataSourceBasic = Pick<
  DataSourceAttributes,
  'id' | 'name' | 'created_at' | 'updated_at'
>;

type MunicipalityBasic = Pick<
  MunicipalityAttributes,
  'id' | 'name' | 'created_at' | 'updated_at'
>;

export interface ReportWithActions extends ReportBasic {
  actions: DeleteActions;
}

export interface MapPlotWithActions extends PlotBasic {
  actions: DeleteActions;
}

export interface MunicipalityWithActions extends MunicipalityBasic {
  actions: DeleteActions;
}

export interface IMap extends MapBasic {
  Reports?: ReportWithActions[];
  Plots?: MapPlotWithActions[];
  MapDatalayers?: MapDatalayerWithActions[];
  Municipalities?: MunicipalityWithActions[];
  DataLayers?: DataLayerBasic[];
}

export interface IDataLayer extends DataLayerBasic {
  Maps?: MapWithActions[];
  Plots?: PlotBasic[];
}

export interface IDatasource extends DataSourceBasic {
  DataLayers?: IDataLayer[];
}

export interface IMunicipality extends MunicipalityBasic {
  Maps?: MapWithActions[];
}

export enum DeleteActions {
  REMOVE = 'remove',
  DISASSOCIATE = 'disassociate',
}

export interface IProcessedDataLayer extends IDataLayer {
  actions: DeleteActions;
}

export interface IProcessedDataSource extends IDatasource {
  actions: DeleteActions;
}

export interface IProcessedMap extends IMap {
  actions: DeleteActions;
  DataLayers?: DataLayerBasic[];
}

export interface IProcessedMunicipality extends IMunicipality {
  actions: DeleteActions;
}

export interface IPlot extends PlotBasic {
  Maps?: MapWithActions[];
  DataLayer?: DataLayerBasic;
}

export interface IProcessedPlot extends IPlot {
  actions: DeleteActions;
  DataLayer?: DataLayerWithActions;
}

export interface IDataSourceDependenciesResponse {
  DataSource: IProcessedDataSource;
}

export interface IDataLayerDependenciesResponse {
  DataLayer: IProcessedDataLayer;
}

export interface IMapDependenciesResponse {
  Map: IProcessedMap;
}

export interface IMunicipalityDependenciesResponse {
  Municipality: IProcessedMunicipality;
}

export interface IPlotDependenciesResponse {
  Plot: IProcessedPlot;
}

export interface MapWithActions extends IMap {
  actions: DeleteActions;
}

export interface DataLayerWithActions extends DataLayerBasic {
  actions: DeleteActions;
}

export interface MapDatalayerWithActions extends MapDatalayerBasic {
  actions: DeleteActions;
  id?: string;
  DataLayer?: DataLayerBasic;
}

export interface MapLayer {
  key: string;
  name: string;
  created_at: string;
  updated_at: string;
  actions: DeleteActions;
  Map: MapWithActions;
}

export interface MapWithLayerDependencies extends MapBasic {
  MapDatalayers?: Array<
    MapDatalayerBasic & {
      created_at: string;
      updated_at: string;
    }
  >;
  Reports?: ReportBasic[];
}

export interface MapWithPlotDependencies extends MapBasic {
  Plots?: Array<
    PlotBasic & {
      data_layer_id: string;
    }
  >;
  Reports?: ReportBasic[];
}

export interface IMapLayerDependenciesResponse {
  Layer: MapLayer;
}

export interface MapPlot extends PlotBasic {
  data_layer_id: string;
  actions: DeleteActions;
  Map: {
    id: string;
    name: string;
    style_url: string;
    created_at: Date;
    updated_at: Date;
    actions: DeleteActions;
    Reports?: ReportWithActions[];
  };
}

export interface IMapPlotDependenciesResponse {
  Plot: MapPlot;
}

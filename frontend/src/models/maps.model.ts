export interface Configuration {
  [key: string]: string;
}

export interface MapLayersPlots {
  id: string;
  configuration: Configuration;
}

export interface MapLayersPlotsModel {
  id: string;
  name: string;
  configuration: Configuration;
}

export type MapScope = 'PRIVATE' | 'RESTRICTED' | 'PUBLIC';

export interface MapsModel {
  id: string;
  name: string;
  scope: MapScope;
  description: string;
  data: string;
  layers: MapLayersPlotsModel[];
  plots: MapLayersPlotsModel[];
}

export interface MapsFormData {
  id?: string;
  name: string;
  scope: MapScope;
  description: string;
  data: string;
  layers: MapLayersPlots[];
  plots: MapLayersPlots[];
}

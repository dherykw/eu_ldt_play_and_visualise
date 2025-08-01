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
export type MapStyle = 'positron' | 'bright' | 'liberty';

export interface MapsModel {
  id: string;
  name: string;
  scope: MapScope;
  style_url: MapStyle;
  description: string;
  map_image: string;
  layers: MapLayersPlotsModel[];
  plots: MapLayersPlotsModel[];
}

export interface MapsFormData {
  id?: string;
  name: string;
  scope: MapScope;
  style_url: MapStyle;
  description: string;
  map_image: string;
  layers: MapLayersPlots[];
  plots: MapLayersPlots[];
}

interface ConfigurationLayers {
  name: string;
}

export interface LayerFormData {
  id: string;
  configuration: ConfigurationLayers;
}

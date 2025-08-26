export interface Configuration {
  [key: string]: string;
}

export type LayerType = 'circle' | 'line';
export type PlotType = 'bar';

export interface LayerPlotsCommon {
  key: string;
  name: string;
  color: string;
  visibility: boolean;
}

export interface LayerConfiguration extends LayerPlotsCommon {
  type: LayerType | '';
  opacity: number;
  beforeKey: string | null;
}

export interface PlotConfiguration extends LayerPlotsCommon {
  type: PlotType;
}

export interface MapLayer {
  id: string;
  configuration: LayerConfiguration;
  rhfId?: string;
}

export interface MapPlot {
  id: string;
  configuration: PlotConfiguration;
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
  layers: MapLayer[];
  plots: MapPlot[];
}

export interface MapsFormData extends Omit<MapsModel, 'id'> {
  readonly id?: string;
}

export interface LayerFormData {
  id: string;
  configuration: LayerConfiguration;
}

export interface PlotFormData {
  id: string;
  configuration: PlotConfiguration;
}

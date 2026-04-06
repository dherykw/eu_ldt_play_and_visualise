// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
export interface Configuration {
  [key: string]: string;
}

export type LayerType =
  | 'circle'
  | 'line'
  | 'fill'
  | 'symbol'
  | 'raster'
  | 'background'
  | 'custom'
  | 'fill-extrusion';
export type PlotType = 'bar';

export interface LayerPlotsCommon {
  key: string;
  name: string;
  visibility: boolean;
}

export interface FeatureColor {
  default: string;
  type: 'FIX' | 'CAT' | 'NUM';
  propField?: string;
  catColors?: Record<string, string>;
  minValue?: number;
  maxValue?: number;
  maxColor?: string;
}

export interface LayerConfiguration extends LayerPlotsCommon {
  type: LayerType | '';
  opacity: number;
  beforeKey: string | null;
  propField?: string;
  mapFonts?: string[];
  interactive: boolean;
  height: number;
  unit: string;
  color: string | FeatureColor;
}

export interface PlotConfiguration extends LayerPlotsCommon {
  dataLayerId: string;
}

export interface MapLayer {
  id: string;
  layerId?: string;
  configuration: LayerConfiguration;
  rhfId?: string;
}

export interface MapPlot {
  id: string;
  configuration: PlotConfiguration;
  rhfId?: string;
}

export type MapScope = 'PRIVATE' | 'RESTRICTED' | 'PUBLIC';
export interface MapsModel {
  id: string;
  name: string;
  scope: MapScope;
  style_url: string | undefined;
  description: string;
  map_image?: string;
  layers: MapLayer[];
  plots: MapPlot[];
  municipalities: string[];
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
  dataLayerId: string;
  plotId: string;
  name: string;
  configuration: PlotConfiguration;
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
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
  color: string;
  visibility: boolean;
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
}

export interface PlotConfiguration {
  name: string;
  key: string;
  visibility: boolean;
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
export interface MapsModel {
  id: string;
  name: string;
  scope: MapScope;
  style_url: string | undefined;
  description: string;
  map_image: string;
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
  dataLayerId: string; // Para el primer select (DataLayer)
  plotId: string; // Para el segundo select (Plot específico)
  name: string;
  configuration: PlotConfiguration;
}

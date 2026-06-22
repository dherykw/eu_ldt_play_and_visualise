// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */

import { FeatureColor } from '@ldt-pv/shared';
import { MunicipalitiesModel } from './municipalities.model';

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
  batchExecutionId?: string;
}

export interface PlotConfiguration extends LayerPlotsCommon {
  dataLayerId: string;
  hasBatch?: string;
  batchExecutionId?: string;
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

export enum MapScopeEnum {
  PRIVATE = 'PRIVATE',
  RESTRICTED = 'RESTRICTED',
  PUBLIC = 'PUBLIC',
}

export interface MapActions {
  readOnly: boolean;
  reports: boolean;
}

export interface MapsModel {
  id: string;
  name: string;
  scope: MapScope;
  restricted_read?: string[];
  restricted_write?: string[];
  style_url: string | undefined;
  description: string;
  map_image?: string;
  layers: MapLayer[];
  plots: MapPlot[];
  municipalities: MunicipalitiesModel[];
  actions: MapActions;
}

export interface MapsFormData extends Omit<MapsModel, 'id' | 'municipalities'> {
  readonly id?: string;
  municipalities: string[];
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

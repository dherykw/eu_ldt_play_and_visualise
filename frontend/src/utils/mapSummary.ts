// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { MapLayer } from '../models/maps.model';
import { PlotsModel } from '../models/plots.model';

export interface PlotMapSummary extends PlotsModel {
  dataLayerName: string;
}

export interface LayerMapSummary extends MapLayer {
  dataLayerName: string;
}

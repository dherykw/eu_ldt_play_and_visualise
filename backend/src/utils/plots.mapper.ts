// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  PlotAssociationType,
  PlotConfiguration,
  PlotType,
} from '../types/plots.type';

export interface PlotResponse {
  id: string;
  owner: string;
  name: string;
  associationType: PlotAssociationType;
  plotType: PlotType;
  configuration: PlotConfiguration;
}

export function toPlotResponse(plot: any): PlotResponse {
  return {
    id: plot.id,
    owner: plot.owner_id,
    name: plot.name,
    associationType: plot.association_type,
    plotType: plot.plot_type,
    configuration: plot.configuration,
  };
}

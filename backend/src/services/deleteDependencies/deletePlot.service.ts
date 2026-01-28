// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { Plot } from '@models/plot.model.js';
import { Map as MapModel } from '../../models/map.model.js';
import {
  IPlot,
  IPlotDependenciesResponse,
} from '../../types/deleteDependencies.types.js';
import { processPlotDependencies } from '../../utils/deleteDependencies/processDependencieshelper.js';
import { fetchMapsByPlots } from './helpers/fetchMaps.js';

async function fetchPlotWithRelations(plotId: string): Promise<Plot | null> {
  return Plot.findByPk(plotId, {
    attributes: [
      'id',
      'name',
      'plot_type',
      'created_at',
      'updated_at',
      'data_layer_id',
    ],
    include: [
      {
        model: DataLayer,
        as: 'dataLayer',
        attributes: ['id', 'name', 'created_at', 'updated_at'],
        required: false,
      },
      {
        model: MapModel,
        through: { attributes: [] },
        attributes: ['id', 'name', 'created_at', 'updated_at'],
        required: false,
      },
    ],
  });
}

export async function analyzePlotDependencies(
  dataLayerId: string,
  plotId: string
): Promise<IPlotDependenciesResponse | null> {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  if (!plotId) {
    throw new Error('plotId is required');
  }

  const dataLayer = await DataLayer.findByPk(dataLayerId);
  if (!dataLayer) {
    throw new Error('DataLayer not found');
  }

  const plot = await Plot.findOne({
    where: { id: plotId, data_layer_id: dataLayerId },
  });

  if (!plot) {
    throw new Error('Plot not found');
  }

  const plotWithMaps = await fetchPlotWithRelations(plotId);
  if (!plotWithMaps) {
    throw new Error('Plot not found');
  }

  const plainData = plotWithMaps.toJSON() as IPlot;

  const mapsWithPlots = await fetchMapsByPlots([plotId]);

  if (mapsWithPlots.length > 0) {
    plainData.Maps = mapsWithPlots.map((map: MapModel) =>
      map.toJSON()
    ) as unknown as typeof plainData.Maps;
  }

  const result = processPlotDependencies(plainData);

  return result;
}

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
  IDataLayer,
  IDataLayerDependenciesResponse,
  IMap,
} from '../../types/deleteDependencies.types.js';
import { processDataLayerDependencies } from '../../utils/deleteDependencies/processDependencieshelper.js';
import { processDeleteDataLayerDependencies } from './deleteDependencies.service.js';
import {
  fetchMapsByPlots,
  fetchMapsByStyleUrl,
  MAP_INCLUDES,
} from './helpers/fetchMaps.js';

async function fetchDataLayerWithRelations(
  dataLayerId: string
): Promise<DataLayer | null> {
  return DataLayer.findByPk(dataLayerId, {
    include: [
      {
        model: MapModel,
        through: { attributes: [] },
        attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
        required: false,
        include: MAP_INCLUDES,
      },
      {
        model: Plot,
        as: 'Plots',
        attributes: ['id', 'name', 'plot_type', 'created_at', 'updated_at'],
      },
    ],
  });
}

export async function analyzeDataLayerDependencies(
  dataLayerId: string
): Promise<IDataLayerDependenciesResponse | null> {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  const dataLayer = await fetchDataLayerWithRelations(dataLayerId);
  if (!dataLayer) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plainData: any = dataLayer.toJSON();

  const mapsWithStyleUrl = await fetchMapsByStyleUrl([dataLayerId]);

  if (mapsWithStyleUrl.length > 0) {
    const dataLayerMapIds = new Set(
      plainData.Maps?.map((m: any) => m.id) ?? []
    );

    mapsWithStyleUrl.forEach((map: any) => {
      const mapJson = map.toJSON() as IMap;

      if (!dataLayerMapIds.has(mapJson.id)) {
        plainData.Maps ??= [];
        plainData.Maps.push(mapJson);
      }
    });
  }

  const plotIds = plainData.Plots?.map((p: any) => p.id) ?? [];
  const mapsWithPlots = await fetchMapsByPlots(plotIds);

  if (mapsWithPlots.length > 0) {
    const dataLayerPlotIds = plainData.Plots?.map((p: any) => p.id) ?? [];

    mapsWithPlots.forEach((map: any) => {
      const mapJson = map.toJSON() as IMap;
      const mapPlots = mapJson.Plots ?? [];

      const hasPlotFromThisLayer = mapPlots.some((p: any) =>
        dataLayerPlotIds.includes(p.id)
      );

      if (hasPlotFromThisLayer) {
        const existingMapIds = new Set(
          plainData.Maps?.map((m: any) => m.id) ?? []
        );

        if (!existingMapIds.has(mapJson.id)) {
          plainData.Maps ??= [];
          plainData.Maps.push(mapJson);
        }
      }
    });
  }

  const processedData = processDataLayerDependencies(plainData);

  return { DataLayer: processedData };
}

export async function cascadeDeleteDataLayer(
  dataLayerWithDependencies: IDataLayer,
  userId: string,
  t: any
): Promise<void> {
  await processDeleteDataLayerDependencies(
    dataLayerWithDependencies,
    userId,
    t
  );
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { Plot } from '@models/plot.model.js';
import { Map as MapModel } from '../../models/map.model.js';
import {
  IDataSourceDependenciesResponse,
  IMap,
} from '../../types/deleteDependencies.types.js';
import {
  indexMapsByStyleUrl,
  mergeAdditionalMaps,
} from '../../utils/deleteDependencies/mapIndexers.js';
import { processDataSourceDependencies } from '../../utils/deleteDependencies/processDependencieshelper.js';
import { processDeleteDataLayerDependencies } from './deleteDependencies.service.js';
import {
  fetchMapsByPlots,
  fetchMapsByStyleUrl,
  MAP_INCLUDES,
} from './helpers/fetchMaps.js';

async function fetchDataSourceWithRelations(
  dataSourceId: string
): Promise<DataSource | null> {
  return DataSource.findByPk(dataSourceId, {
    include: [
      {
        model: DataLayer,
        as: 'DataLayers',
        attributes: [
          'id',
          'name',
          'datasource_id',
          'type',
          'created_at',
          'updated_at',
        ],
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
      },
    ],
  });
}

export async function analyzeDataSourcesDependencies(
  dataSourceId: string
): Promise<IDataSourceDependenciesResponse | null> {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  // 1. Fetch DataSource with primary relations
  const dataSource = await fetchDataSourceWithRelations(dataSourceId);
  if (!dataSource) {
    return null;
  }

  const plainData = dataSource.toJSON();

  // 2. Fetch and merge Maps related via style_url
  const dataLayerIds = plainData.DataLayers?.map((dl: any) => dl.id) ?? [];
  const mapsWithStyleUrl = await fetchMapsByStyleUrl(dataLayerIds);

  if (mapsWithStyleUrl.length > 0) {
    const mapsByStyleUrl = indexMapsByStyleUrl(mapsWithStyleUrl);
    mergeAdditionalMaps(plainData.DataLayers, mapsByStyleUrl);
  }

  // 3. Fetch and merge Maps related via Plots
  const plotIds =
    plainData.DataLayers?.flatMap(
      (dl: any) => dl.Plots?.map((p: any) => p.id) ?? []
    ) ?? [];

  const mapsWithPlots = await fetchMapsByPlots(plotIds);

  if (mapsWithPlots.length > 0) {
    // Merge Maps found via Plots into each DataLayer
    plainData.DataLayers?.forEach((dataLayer: any) => {
      const dataLayerPlotIds = dataLayer.Plots?.map((p: any) => p.id) ?? [];

      mapsWithPlots.forEach((map: any) => {
        const mapJson = map.toJSON() as IMap;
        const mapPlots = mapJson.Plots ?? [];

        // Only add this map if it has plots from this dataLayer
        const hasPlotFromThisLayer = mapPlots.some((p: any) =>
          dataLayerPlotIds.includes(p.id)
        );

        if (hasPlotFromThisLayer) {
          const existingMapIds = new Set(
            dataLayer.Maps?.map((m: any) => m.id) ?? []
          );

          if (!existingMapIds.has(mapJson.id)) {
            dataLayer.Maps ??= [];
            dataLayer.Maps.push(mapJson);
          }
        }
      });
    });
  }

  // 4. Process dependencies and determine actions
  const result = processDataSourceDependencies(plainData);

  return result;
}

export async function cascadeDeleteDataSource(
  dataSourceWithDependencies: IDataSourceDependenciesResponse,
  userId: string,
  t: any
): Promise<void> {
  const { DataSource: dataSourceDependencies } = dataSourceWithDependencies;

  for (const dataLayer of dataSourceDependencies.DataLayers ?? []) {
    await processDeleteDataLayerDependencies(dataLayer, userId, t);
  }
}

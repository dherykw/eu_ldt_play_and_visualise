// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { MapDatalayer } from '@models/mapDatalayer.model.js';
import { Municipality } from '@models/municipality.model.js';
import { Plot } from '@models/plot.model.js';
import { Report } from '@models/report.model.js';
import { SecurityConfiguration as SecurityConfigModel } from '@models/securityConfiguration.model.js';
import { SourceConfiguration as SourceConfigModel } from '@models/sourceConfiguration.model.js';
import { Op } from 'sequelize';
import { Map as MapModel } from '../models/map.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import { deleteAssetHandler } from '../utils/assetHelper.js';
import {
  DeleteActions,
  IDataLayer,
  IDataSourceDependenciesResponse,
  IMap,
  MapWithActions,
} from '../utils/deleteDataSources/interfaces.js';
import { processDataSourceDependencies } from '../utils/mapDependencieshelper.js';
import { updateAssetWithLineage } from './asset.service.js';
import { deleteDataLayerService } from './dataLayer.service.js';
import {
  deleteMapService,
  dissasociateMapDataLayerService,
  dissasociateMapPlotService,
} from './map.service.js';
import { deletePlotService } from './plot.service.js';
import {
  deleteReportService,
  getReportByIdService,
  updateReportService,
} from './report.service.js';

const MAP_INCLUDES = [
  {
    model: MapDatalayer,
    as: 'MapDatalayers',
    attributes: ['key', 'datalayer_id', 'configuration'],
    required: false,
  },
  {
    model: Municipality,
    as: 'Municipalities',
    through: { attributes: [] },
    attributes: ['id', 'name'],
  },
  {
    model: Report,
    as: 'Reports',
    attributes: ['id', 'name', 'layers', 'plots'],
  },
  {
    model: Plot,
    through: { attributes: [] },
    attributes: ['id', 'name', 'plot_type'],
  },
];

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

async function fetchMapsByStyleUrl(
  dataLayerIds: string[]
): Promise<MapModel[]> {
  if (dataLayerIds.length === 0) return [];

  return MapModel.findAll({
    where: {
      style_url: { [Op.in]: dataLayerIds },
    },
    attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
    include: MAP_INCLUDES,
  });
}

async function fetchMapsByPlots(plotIds: string[]): Promise<MapModel[]> {
  if (plotIds.length === 0) return [];

  return MapModel.findAll({
    attributes: ['id', 'name', 'style_url', 'created_at', 'updated_at'],
    include: [
      {
        model: Plot,
        through: { attributes: [] },
        where: { id: { [Op.in]: plotIds } },
        attributes: ['id', 'name', 'plot_type'],
        required: true,
      },
      {
        model: MapDatalayer,
        as: 'MapDatalayers',
        attributes: ['key', 'datalayer_id', 'configuration'],
        required: false,
      },
      {
        model: Municipality,
        as: 'Municipalities',
        through: { attributes: [] },
        attributes: ['id', 'name'],
      },
      {
        model: Report,
        as: 'Reports',
        attributes: ['id', 'name', 'layers', 'plots'],
      },
    ],
  });
}

function indexMapsByStyleUrl(maps: MapModel[]): Map<string, MapWithActions[]> {
  const mapsByStyleUrl = new Map<string, MapWithActions[]>();

  maps.forEach((map) => {
    const mapJson = map.toJSON() as unknown as MapWithActions;
    const styleUrl = mapJson.style_url;

    if (!mapsByStyleUrl.has(styleUrl)) {
      mapsByStyleUrl.set(styleUrl, []);
    }
    mapsByStyleUrl.get(styleUrl)!.push(mapJson);
  });

  return mapsByStyleUrl;
}

function mergeAdditionalMaps(
  dataLayers: IDataLayer[] | undefined,
  mapsByStyleUrl: Map<string, MapWithActions[]>
): void {
  dataLayers?.forEach((dataLayer) => {
    const additionalMaps = mapsByStyleUrl.get(dataLayer.id) ?? [];

    if (additionalMaps.length === 0) return;

    const existingMapIds = new Set(
      dataLayer.Maps?.map((m: MapWithActions) => m.id) ?? []
    );

    const newMaps = additionalMaps.filter(
      (m: MapWithActions) => !existingMapIds.has(m.id)
    );

    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    if (!dataLayer.Maps) {
      dataLayer.Maps = [];
    }

    dataLayer.Maps.push(...newMaps);
  });
}

// function logAnalysisResults(
//   plainData: any,
//   result: IDataSourceDependenciesResponse
// ): void {
//   if (process.env.NODE_ENV !== 'development') return;

//   console.log('DataSource to analyze:');
//   console.dir(plainData, { depth: null, colors: true });

//   console.log('Processed dependencies result:');
//   console.log(JSON.stringify(result, null, 2));
// }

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

async function cascadeDeleteDataSource(
  dataSourceId: string,
  dataSourceWithDependencies: IDataSourceDependenciesResponse,
  userId: string
): Promise<void> {
  const { DataSource: dataSourceDependencies } = dataSourceWithDependencies;

  for (const dataLayer of dataSourceDependencies.DataLayers ?? []) {
    for (const map of dataLayer.Maps ?? []) {
      //diassociate layers
      for (const mapDatalayer of map.MapDatalayers ?? []) {
        if (mapDatalayer.actions === DeleteActions.DISASSOCIATE) {
          await dissasociateMapDataLayerService(
            map.id,
            mapDatalayer.datalayer_id
          );
        }
      }
      //diassociate plots
      for (const mapPlot of map.Plots ?? []) {
        if (mapPlot.actions === DeleteActions.DISASSOCIATE) {
          await dissasociateMapPlotService(map.id, mapPlot.id);
        }
      }
      //handle reports
      if (map.actions === DeleteActions.DISASSOCIATE) {
        const mapDataLayersKeys = new Set(
          (map.MapDatalayers ?? [])
            .filter((mdl) => mdl.actions === DeleteActions.DISASSOCIATE)
            .map((mdl) => mdl.key)
        );

        const mapPlotsIds = new Set(
          (map.Plots ?? [])
            .filter((plot) => plot.actions === DeleteActions.DISASSOCIATE)
            .map((plot) => plot.id)
        );

        for (const report of map.Reports ?? []) {
          const updatedReportLayers = report.layers.filter(
            (layerKey) => !mapDataLayersKeys.has(layerKey)
          );

          const updatedReportPlots = report.plots.filter(
            (plotId) => !mapPlotsIds.has(plotId)
          );

          const layersChanged =
            updatedReportLayers.length !== report.layers.length;
          const plotsChanged =
            updatedReportPlots.length !== report.plots.length;

          const actualReport = await getReportByIdService(
            report.id,
            map.id,
            userId
          );

          if (layersChanged || plotsChanged) {
            await updateReportService(
              map.id,
              report.id,
              {
                ...actualReport,
                layers: updatedReportLayers,
                plots: updatedReportPlots,
              },
              userId,
              updatedReportLayers.length === 0
            );
          }
        }
      } else if (map.actions === DeleteActions.REMOVE) {
        for (const report of map.Reports ?? []) {
          await deleteReportService(report.id, map.id, userId);
        }

        await deleteMapService(map.id, userId);
      }
    }

    for (const plot of dataLayer.Plots ?? []) {
      await deletePlotService(dataLayer.id, plot.id, userId);
    }

    await deleteDataLayerService(dataLayer.id, userId);
  }
}

export async function deleteDataSourceService(
  dataSourceId: string,
  token: any,
  deleteAll: boolean = false,
  userId: string
) {
  const t = await DataSource.sequelize?.transaction();

  try {
    if (!dataSourceId) {
      throw new Error('dataSourceId is required');
    }

    const dataSourceWithDependencies =
      await analyzeDataSourcesDependencies(dataSourceId);

    console.log('dataSourceWithDependencies:');
    console.log(JSON.stringify(dataSourceWithDependencies, null, 2));

    const dataSource = await DataSource.findByPk(dataSourceId, {
      transaction: t,
    });

    if (!dataSource) {
      throw new Error('dataSource not found');
    }

    if (deleteAll) {
      await cascadeDeleteDataSource(
        dataSourceId,
        dataSourceWithDependencies!,
        userId
      );
    } else {
      await t?.rollback();
      return {
        dependencies: dataSourceWithDependencies,
      };
    }

    await SourceConfigModel.destroy({
      where: { datasource_id: dataSourceId },
      transaction: t,
    });

    await SecurityConfigModel.destroy({
      where: { datasource_id: dataSourceId },
      transaction: t,
    });

    await dataSource.destroy({ transaction: t });

    const { userInfo } = await authProvider.getUserInfo(token);

    const assetsData = await deleteAssetHandler(dataSourceId, userInfo.sub);

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      t
    );

    await t?.commit();
    return { deleted: true };
  } catch (error) {
    await t?.rollback();
    throw error;
  }
}

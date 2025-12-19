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
  IDataLayer,
  IDataSourceDependenciesResponse,
  IMap,
} from '../utils/deleteDataSources/interfaces.js';
import { processDataSourceDependencies } from '../utils/mapDependencieshelper.js';
import { updateAssetWithLineage } from './asset.service.js';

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

function indexMapsByStyleUrl(maps: MapModel[]): Map<string, IMap[]> {
  const mapsByStyleUrl = new Map<string, IMap[]>();

  maps.forEach((map) => {
    const mapJson = map.toJSON() as IMap;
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
  mapsByStyleUrl: Map<string, IMap[]>
): void {
  dataLayers?.forEach((dataLayer) => {
    const additionalMaps = mapsByStyleUrl.get(dataLayer.id) ?? [];

    if (additionalMaps.length === 0) return;

    const existingMapIds = new Set(
      dataLayer.Maps?.map((m: IMap) => m.id) ?? []
    );

    const newMaps = additionalMaps.filter(
      (m: IMap) => !existingMapIds.has(m.id)
    );

    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    if (!dataLayer.Maps) {
      dataLayer.Maps = [];
    }

    dataLayer.Maps.push(...newMaps);
  });
}

function logAnalysisResults(
  plainData: any,
  result: IDataSourceDependenciesResponse
): void {
  if (process.env.NODE_ENV !== 'development') return;

  console.log('DataSource to analyze:');
  console.dir(plainData, { depth: null, colors: true });

  console.log('Processed dependencies result:');
  console.log(JSON.stringify(result, null, 2));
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

  // 3. Process dependencies and determine actions
  const result = processDataSourceDependencies(plainData);

  // 4. Log results (development only)
  logAnalysisResults(plainData, result);

  return result;
}

export async function deleteDataSourceService(
  dataSourceId: string,
  token: any,
  deleteAll: boolean = false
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
      // include: [
      //   { model: Municipality, as: 'Municipalities' },
      //   { model: DataLayer, as: 'DataLayers' },
      // ],
      transaction: t,
    });

    if (!dataSource) {
      throw new Error('dataSource not found');
    }

    if (deleteAll) {
      //TO DO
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

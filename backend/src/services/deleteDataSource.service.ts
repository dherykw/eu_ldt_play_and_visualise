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
    IDataSourceDependenciesResponse,
    processDataSourceDependencies,
} from '../utils/mapDependencieshelper.js';
import { updateAssetWithLineage } from './asset.service.js';

interface DataSourceDependencies {
  id: string;
  name: string;
  Municipalities?: Array<{
    id: string;
    name: string;
  }>;
  DataLayers?: Array<{
    id: string;
    name: string;
    datasource_id: string;
    type: string;
    Maps?: Array<{
      id: string;
      name: string;
      style_url: string;
      MapDatalayers?: Array<{
        key: string;
        datalayer_id: string;
        configuration: any;
      }>;
      Reports?: Array<{
        id: string;
        name: string;
        layers: any;
        plots: any;
      }>;
      Plots?: Array<{
        id: string;
        name: string;
        plot_type: string;
      }>;
    }>;
    Plots?: Array<{
      id: string;
      name: string;
      plot_type: string;
    }>;
  }>;
}

interface IMap {
  id: string;
  name: string;
  style_url: string;
  Municipalities?: Array<{ id: string; name: string }>;
  Reports?: any[];
  Plots?: any[];
  map_datalayer?: any;
  MapDatalayers?: Array<{
    key: string;
    datalayer_id: string;
    configuration: any;
  }>;
}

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

export async function analyzeDataSourcesDependencies(
  dataSourceId: string
): Promise<IDataSourceDependenciesResponse | null> {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  const dataSource = await DataSource.findByPk(dataSourceId, {
    include: [
      {
        model: Municipality,
        as: 'Municipalities',
        through: { attributes: [] },
      },
      {
        model: DataLayer,
        as: 'DataLayers',
        attributes: ['id', 'name', 'datasource_id', 'type'],
        include: [
          {
            model: MapModel,
            through: { attributes: [] },
            attributes: ['id', 'name', 'style_url'],
            required: false,
            include: MAP_INCLUDES,
          },
          {
            model: Plot,
            as: 'Plots',
            attributes: ['id', 'name', 'plot_type'],
          },
        ],
      },
    ],
  });

  if (!dataSource) {
    return null;
  }

  const plainData = dataSource.toJSON();

  // Query to obtains all maps that could be associated to data layers via style_url
  const dataLayerIds = plainData.DataLayers?.map((dl) => dl.id) ?? [];

  if (dataLayerIds.length > 0) {
    const mapsWithStyleUrl = await MapModel.findAll({
      where: {
        style_url: { [Op.in]: dataLayerIds },
      },
      attributes: ['id', 'name', 'style_url'],
      include: MAP_INCLUDES,
    });

    //  Group maps by style_url (dataLayerId)
    const mapsByStyleUrl = new Map<string, any[]>();
    mapsWithStyleUrl.forEach((map) => {
      const mapJson = map.toJSON();
      const styleUrl = mapJson.style_url;
      if (!mapsByStyleUrl.has(styleUrl)) {
        mapsByStyleUrl.set(styleUrl, []);
      }
      mapsByStyleUrl.get(styleUrl)!.push(mapJson);
    });

    // Add the maps to the corresponding data layers
    plainData.DataLayers?.forEach((dataLayer) => {
      const additionalMaps = mapsByStyleUrl.get(dataLayer.id) ?? [];

      if (additionalMaps.length > 0) {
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
      }
    });
  }

  const result = processDataSourceDependencies(plainData);

  console.log('DataSource to analyze:');
  console.dir(plainData, { depth: null, colors: true });

  console.log('Processed dependencies result:');
  console.log(JSON.stringify(result, null, 2));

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

    const hasAssociations =
      (dataSourceWithDependencies?.DataSource?.Municipalities &&
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        dataSourceWithDependencies.DataSource.Municipalities.length > 0) ||
      (dataSourceWithDependencies?.DataSource?.DataLayers &&
        dataSourceWithDependencies.DataSource.DataLayers.length > 0);

    if (hasAssociations && !deleteAll) {
      await t?.rollback();
      return {
        hasAssociations: true,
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

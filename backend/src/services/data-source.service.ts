// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { col, fn, Op, where } from 'sequelize';
import { DataLayer } from '../models/dataLayer.model.js';
import { DataSource } from '../models/dataSource.model.js';
import { Map as MapModel } from '../models/map.model.js';
import { MapDatalayer } from '../models/mapDatalayer.model.js';
import { Municipality } from '../models/municipality.model.js';
import { Plot } from '../models/plot.model.js';
import { Report } from '../models/report.model.js';
import { SecurityConfiguration as SecurityConfigModel } from '../models/securityConfiguration.model.js';
import { SourceConfiguration as SourceConfigModel } from '../models/sourceConfiguration.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import { AssetsType } from '../types/asset.type.js';
import {
  DataSourceBody,
  SecurityConfiguration,
  SecurityType,
  SourceType,
} from '../types/dataSource.types.js';
import { Roles } from '../types/roles.enum.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import {
  toDataSourceResponse,
  toDataSourceTechnicianResponse,
} from '../utils/datasources.mapper.js';
import {
  IDataSourceDependenciesResponse,
  processDataSourceDependencies,
} from '../utils/mapDependencieshelper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';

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

export function buildSecurityConfigData(
  securityConfig: SecurityConfiguration,
  dataSourceId?: string,
  isUpdate: boolean = false
) {
  const data: any = {
    security_type_id: securityConfig.type,
    headers: securityConfig.headers,
  };

  if (dataSourceId && !isUpdate) {
    data.datasource_id = dataSourceId;
  }

  if (securityConfig.type === SecurityType.EXTERNAL_OAUTH2) {
    data.auth_server = securityConfig.authServer ?? null;
    data.client_id = securityConfig.clientId ?? null;
    data.client_secret = securityConfig.clientSecret ?? null;
  } else if (isUpdate) {
    data.auth_server = null;
    data.client_id = null;
    data.client_secret = null;
  }

  return data;
}

export async function getDataSourceByNameService(name: string) {
  if (!name) {
    throw new Error('Name is required');
  }

  const dataSource = await DataSource.findOne({
    where: where(fn('unaccent', col('name')), {
      [Op.iLike]: fn('unaccent', name),
    }),
  });

  return dataSource;
}

export async function createDataSourceService(
  body: DataSourceBody,
  token: string | undefined
) {
  const t = await DataSource.sequelize?.transaction();

  try {
    const {
      name,
      sourceConfiguration,
      securityConfiguration,
      municipalities = [],
      dataLayers = [],
    } = body;

    if (!Object.values(SourceType).includes(sourceConfiguration.type)) {
      throw new Error('Invalid source type');
    }
    if (!Object.values(SecurityType).includes(securityConfiguration.type)) {
      throw new Error('Invalid security type');
    }

    const existingDataSource = await getDataSourceByNameService(name);
    if (existingDataSource) {
      throw new Error('Data source name already exists');
    }

    const dataSource = await DataSource.create({ name }, { transaction: t });
    if (!dataSource?.dataValues?.id) {
      throw new Error('Failed to create data source');
    }

    const sourceConfig = await SourceConfigModel.create(
      {
        datasource_id: dataSource.dataValues.id,
        source_type_id: sourceConfiguration.type,
        url: sourceConfiguration.url,
        headers: sourceConfiguration.headers,
      },
      { transaction: t }
    );

    const securityConfigData = buildSecurityConfigData(
      securityConfiguration,
      dataSource.dataValues.id,
      false
    );

    const securityConfig = await SecurityConfigModel.create(
      securityConfigData,
      { transaction: t }
    );

    if (municipalities.length > 0) {
      const municipalityIds = municipalities.map((id: string) => id.trim());
      const municipalityInstances = await Municipality.findAll({
        where: { id: { [Op.in]: municipalityIds } },
        transaction: t,
      });
      await dataSource.setMunicipalities(municipalityInstances, {
        transaction: t,
      });
    }

    if (dataLayers.length > 0) {
      const dataLayerIds = dataLayers.map((id: string) => id.trim());
      const dataLayerInstances = await DataLayer.findAll({
        where: { id: { [Op.in]: dataLayerIds } },
        transaction: t,
      });
      await dataSource.setDataLayers(dataLayerInstances, { transaction: t });
    }

    const { userInfo } = await authProvider.getUserInfo(token);
    const assetBody = await createAssetHandler(
      body,
      [],
      userInfo.sub,
      dataSource.dataValues,
      dataSource.dataValues.id,
      AssetsType.DATASOURCE
    );

    await insertAsset(assetBody, t);

    await t?.commit();

    return {
      id: dataSource.dataValues.id,
      name: dataSource.dataValues.name,
      sourceConfiguration: {
        type: sourceConfig.source_type_id,
        url: sourceConfig.url,
        headers: sourceConfig.headers,
      },
      securityConfiguration: {
        type: securityConfig.security_type_id,
        authServer: securityConfig.auth_server,
        clientId: securityConfig.client_id,
        clientSecret: securityConfig.client_secret,
        headers: securityConfig.headers,
      },
    };
  } catch (error) {
    await t?.rollback();
    throw error;
  }
}

export async function listDataSourcesService(params: any, token: any) {
  const filter = buildQuery(params, DataSource);
  const dataSources = await DataSource.findAll({
    where: filter,
    include: [
      {
        model: Municipality,
        as: 'Municipalities',
        through: { attributes: [] },
      },
      { model: DataLayer, as: 'DataLayers' },
    ],
  });

  const { roles } = await authProvider.getUserInfo(token);

  if (roles.includes(Roles.TECHNICIAN)) {
    return Promise.all(
      dataSources.map(async (ds) => {
        return toDataSourceTechnicianResponse(ds);
      })
    );
  }

  return Promise.all(
    dataSources.map(async (ds) => {
      const { id } = ds.dataValues;
      const sourceConfig = await SourceConfigModel.findOne({
        where: { datasource_id: id },
      });
      const securityConfig = await SecurityConfigModel.findOne({
        where: { datasource_id: id },
      });

      return toDataSourceResponse(ds, sourceConfig, securityConfig);
    })
  );
}

export async function getDataSourceByIdService(
  dataSourceId: string,
  token: any
) {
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
      { model: DataLayer, as: 'DataLayers' },
    ],
  });

  if (!dataSource) {
    throw new Error('Data source not found');
  }

  const sourceConfig = await SourceConfigModel.findOne({
    where: { datasource_id: dataSource.dataValues.id },
  });
  const securityConfig = await SecurityConfigModel.findOne({
    where: { datasource_id: dataSource.dataValues.id },
  });

  const { roles } = await authProvider.getUserInfo(token);

  if (roles.includes(Roles.TECHNICIAN)) {
    return toDataSourceTechnicianResponse(dataSource);
  }

  return toDataSourceResponse(dataSource, sourceConfig, securityConfig);
}

// export async function analyzeDataSourcesDependencies(
//   dataSourceId: string
// ): Promise<IDataSourceDependenciesResponse | null> {
//   if (!dataSourceId) {
//     throw new Error('dataSourceId is required');
//   }

//   const dataSource = await DataSource.findByPk(dataSourceId, {
//     include: [
//       {
//         model: Municipality,
//         as: 'Municipalities',
//         through: { attributes: [] },
//       },
//       {
//         model: DataLayer,
//         as: 'DataLayers',
//         attributes: ['id', 'name', 'datasource_id', 'type'],
//         subQuery: false,
//         include: [
//           {
//             model: MapModel,
//             attributes: ['id', 'name', 'style_url'],
//             subQuery: false,
//             include: [
//               {
//                 model: MapDatalayer,
//                 as: 'MapDatalayers',
//                 attributes: ['key', 'datalayer_id', 'configuration'],
//                 required: false,
//               },
//               {
//                 model: Municipality,
//                 as: 'Municipalities',
//                 through: { attributes: [] },
//                 attributes: ['id', 'name'],
//               },
//               {
//                 model: Report,
//                 as: 'Reports',
//                 attributes: ['id', 'name', 'layers', 'plots'],
//               },
//               {
//                 model: Plot,
//                 through: { attributes: [] },
//                 attributes: ['id', 'name', 'plot_type'],
//               },
//             ],
//           },
//           {
//             model: Plot,
//             as: 'Plots',
//             attributes: ['id', 'name', 'plot_type'],
//           },
//         ],
//       },
//     ],
//   });

//   // processDataSourceDependencies(dataSource!);

//   const plainData = dataSource?.toJSON() as DataSourceDependencies;
//   const result = processDataSourceDependencies(plainData);

//   console.log('DataSource to analyze:');
//   console.dir(plainData, { depth: null, colors: true });

//   // return plainData as DataSourceDependencies | null;
//   console.log('Processed dependencies result:');
//   console.log(JSON.stringify(result, null, 2));
//   return result;
// }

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
        subQuery: false,
        include: [
          {
            model: MapModel,
            through: { attributes: [] },
            attributes: ['id', 'name', 'style_url'],
            required: false,
            include: [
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
            ],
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

  const plainData = dataSource?.toJSON() as DataSourceDependencies;

  // Enhance DataLayers with Maps where style_url matches DataLayer id
  if (plainData?.DataLayers && plainData.DataLayers.length > 0) {
    for (const dataLayer of plainData.DataLayers) {
      const mapsWithStyleUrl = await MapModel.findAll({
        where: { style_url: dataLayer.id },
        attributes: ['id', 'name', 'style_url'],
        include: [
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
        ],
      });

      // Combine maps avoiding duplicates
      if (mapsWithStyleUrl.length > 0) {
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        const existingMapIds = new Set(dataLayer.Maps?.map((m) => m.id) || []);
        const newMaps = mapsWithStyleUrl
          .map((m) => m.toJSON())
          .filter((m) => !existingMapIds.has(m.id));

        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        if (!dataLayer.Maps) {
          dataLayer.Maps = [];
        }
        dataLayer.Maps.push(...(newMaps as any));
      }
    }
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

export async function updateDataSourceService(
  dataSourceId: string,
  body: DataSourceBody,
  token: string | undefined
) {
  const t = await DataSource.sequelize?.transaction();

  try {
    if (!dataSourceId) {
      throw new Error('dataSourceId is required');
    }

    const dataSource = await DataSource.findByPk(dataSourceId, {
      transaction: t,
    });
    if (!dataSource) {
      await t?.rollback();
      return null;
    }

    if (body.name) {
      const findDataSourceByName = await getDataSourceByNameService(body.name);
      if (findDataSourceByName && findDataSourceByName.id !== dataSourceId) {
        throw new Error('Data source name already exists');
      }
    }

    if (body.name) {
      await DataSource.update(
        { name: body.name },
        { where: { id: dataSourceId }, transaction: t }
      );
    }

    if (body.sourceConfiguration) {
      await SourceConfigModel.update(
        {
          source_type_id: body.sourceConfiguration.type,
          url: body.sourceConfiguration.url,
          headers: body.sourceConfiguration.headers,
        },
        { where: { datasource_id: dataSourceId }, transaction: t }
      );
    }

    if (body.securityConfiguration) {
      const updateSecurityConfigData = buildSecurityConfigData(
        body.securityConfiguration,
        undefined,
        true
      );
      await SecurityConfigModel.update(updateSecurityConfigData, {
        where: { datasource_id: dataSourceId },
        transaction: t,
      });
    }

    const { userInfo } = await authProvider.getUserInfo(token);
    const assetsData = await updateAssetHandler(
      body,
      dataSourceId,
      userInfo.sub,
      DataSource,
      []
    );

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      t
    );

    await t?.commit();
    return getDataSourceByIdService(dataSourceId, token);
  } catch (error) {
    await t?.rollback();
    throw error;
  }
}

import { col, fn, Op, where } from 'sequelize';
import { createAsset, updateAsset } from '@controllers/asset.controller';
import { DataLayer } from '../models/dataLayer.model.js';
import { DataSource } from '../models/dataSource.model.js';
import { Municipality } from '../models/municipality.model.js';
import { SecurityConfiguration as SecurityConfigModel } from '../models/securityConfiguration.model.js';
import { SourceConfiguration as SourceConfigModel } from '../models/sourceConfiguration.model.js';
import {
  DataSourceBody,
  SecurityType,
  SourceType,
} from '../types/dataSource.types.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { authProvider } from '../providers/provider-resolver';
import {
  AssetChangeType,
  AssetBody,
  AssetsType,
  RelationType,
  AssetLineageType,
  ActionType,
} from '../types/asset.type';
import { getAssetByDataId } from './asset.service';
import { extractPrimitiveValues } from '../utils/processJson.js';

export async function createDataSourceService(
  body: any,
  transaction: any,
  token: any
) {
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

  const dataSource = await DataSource.create({ name }, { transaction });
  if (!dataSource?.dataValues?.id) {
    throw new Error('Failed to create data source');
  }

  const sourceConfig = await SourceConfigModel.create(
    {
      datasource_id: dataSource.dataValues.id,
      source_type_id: sourceConfiguration.type,
      url: sourceConfiguration.url,
    },
    { transaction }
  );

  const securityConfig = await SecurityConfigModel.create(
    {
      datasource_id: dataSource.dataValues.id,
      security_type_id: securityConfiguration.type,
      client_id: securityConfiguration.clientId,
      client_secret: securityConfiguration.clientSecret,
      auth_server: securityConfiguration.authServer,
    },
    { transaction }
  );

  if (municipalities.length > 0) {
    const municipalityIds: string[] = municipalities.map((id: string) =>
      id.trim()
    );
    const municipalityInstances = await Municipality.findAll({
      where: { id: { [Op.in]: municipalityIds } },
    });
    await dataSource.setMunicipalities(municipalityInstances);
  }

  if (dataLayers.length > 0) {
    const dataLayerIds: string[] = dataLayers.map((id: string) => id.trim());
    const dataLayerInstances = await DataLayer.findAll({
      where: { id: { [Op.in]: dataLayerIds } },
    });
    await dataSource.setDataLayers(dataLayerInstances);
  }

  const fields = extractPrimitiveValues(body);

  const { userInfo } = await authProvider.getUserInfo(token);

  const assetChange: AssetChangeType = {
    user_id: userInfo.sub,
    action: ActionType.CREATE,
    fields,
  };

  const dataLayerLineages = (
    await Promise.all(
      (dataSource.dataValues.DataLayers ?? []).map(async (data) => {
        const lineage = await getAssetByDataId(data.id);
        return lineage
          ? {
              asset_id: lineage.dataValues.id,
              relation: RelationType.CHILD,
            }
          : null;
      })
    )
  ).filter(Boolean) as AssetLineageType[];

  const municipalityLineages = (
    await Promise.all(
      (dataSource.dataValues.Municipalities ?? []).map(async (data) => {
        const lineage = await getAssetByDataId(data.id);
        return lineage
          ? {
              asset_id: lineage.dataValues.id,
              relation: RelationType.CHILD,
            }
          : null;
      })
    )
  ).filter(Boolean) as AssetLineageType[];

  const assetLineage: AssetLineageType[] = [
    ...dataLayerLineages.filter(Boolean),
    ...municipalityLineages.filter(Boolean),
  ];

  const assetBody: AssetBody = {
    name: 'Prueba',
    type: AssetsType.DATASOURCE,
    owner: userInfo.sub,
    data_id: dataSource.dataValues.id,
    lineage: assetLineage,
    change: assetChange,
  };

  await createAsset(assetBody, transaction);

  return {
    id: dataSource.dataValues.id,
    name: dataSource.dataValues.name,
    sourceConfiguration: {
      type: sourceConfig.source_type_id,
      url: sourceConfig.url,
    },
    securityConfiguration: {
      type: securityConfig.security_type_id,
      authServer: securityConfig.auth_server,
      clientId: securityConfig.client_id,
      clientSecret: securityConfig.client_secret,
    },
  };
}

export async function listDataSourcesService(params: any) {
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

  return Promise.all(
    dataSources.map(async (ds) => {
      const { id } = ds.dataValues;
      const sourceConfig = await SourceConfigModel.findOne({
        where: { datasource_id: id },
      });
      const securityConfig = await SecurityConfigModel.findOne({
        where: { datasource_id: id },
      });

      return {
        id,
        name: ds.dataValues.name,
        sourceConfiguration: {
          type: sourceConfig?.source_type_id as SourceType,
          url: sourceConfig?.url ?? '',
        },
        securityConfiguration: {
          type: securityConfig?.security_type_id as SecurityType,
          authServer: securityConfig?.auth_server ?? '',
          clientId: securityConfig?.client_id ?? '',
          clientSecret: securityConfig?.client_secret ?? '',
        },
        municipalities: ds.dataValues.Municipalities || [],
        dataLayers: ds.dataValues.DataLayers || [],
      };
    })
  );
}

export async function getDataSourceByIdService(dataSourceId: string) {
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
    return null;
  }

  const sourceConfig = await SourceConfigModel.findOne({
    where: { datasource_id: dataSource.dataValues.id },
  });
  const securityConfig = await SecurityConfigModel.findOne({
    where: { datasource_id: dataSource.dataValues.id },
  });

  return {
    id: dataSource.dataValues.id,
    name: dataSource.dataValues.name,
    sourceConfiguration: {
      type: sourceConfig?.source_type_id as SourceType,
      url: sourceConfig?.url ?? '',
    },
    securityConfiguration: {
      type: securityConfig?.security_type_id as SecurityType,
      authServer: securityConfig?.auth_server ?? '',
      clientId: securityConfig?.client_id ?? '',
      clientSecret: securityConfig?.client_secret ?? '',
    },
    municipalities: dataSource.dataValues.Municipalities || [],
    dataLayers: dataSource.dataValues.DataLayers || [],
  };
}

export async function deleteDataSourceService(
  dataSourceId: string,
  transaction: any,
  token: any
) {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  const dataSource = await DataSource.findByPk(dataSourceId, {
    include: [
      { model: Municipality, as: 'Municipalities' },
      { model: DataLayer, as: 'DataLayers' },
    ],
    transaction,
  });

  if (!dataSource) {
    return { notFound: true };
  }

  const hasAssociations =
    (dataSource.Municipalities && dataSource.Municipalities.length > 0) ||
    (dataSource.DataLayers && dataSource.DataLayers.length > 0);

  if (hasAssociations) {
    return { hasAssociations: true };
  }

  await SourceConfigModel.destroy({
    where: { datasource_id: dataSourceId },
    transaction,
  });

  await SecurityConfigModel.destroy({
    where: { datasource_id: dataSourceId },
    transaction,
  });

  await dataSource.destroy({ transaction });

  const asset = await getAssetByDataId(dataSourceId);

  if (!asset) {
    return { notFound: true };
  }

  const { userInfo } = await authProvider.getUserInfo(token);

  const assetChange: AssetChangeType = {
    user_id: userInfo.sub,
    action: ActionType.DELETE,
  };

  const assetLineage: AssetLineageType[] = [];

  await updateAsset(
    asset.dataValues.id,
    assetChange,
    assetLineage,
    transaction
  );

  return { deleted: true };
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

export async function updateDataSourceService(
  dataSourceId: string,
  body: DataSourceBody,
  transaction: any,
  token: any
) {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  const dataSource = await DataSource.findByPk(dataSourceId);
  if (!dataSource) {
    return null;
  }

  if (body.name) {
    await DataSource.update(
      { name: body.name },
      { where: { id: dataSourceId }, transaction }
    );
  }

  if (body.sourceConfiguration) {
    await SourceConfigModel.update(
      {
        source_type_id: body.sourceConfiguration.type,
        url: body.sourceConfiguration.url,
      },
      {
        where: { datasource_id: dataSourceId },
        transaction,
      }
    );
  }

  if (body.securityConfiguration) {
    await SecurityConfigModel.update(
      {
        security_type_id: body.securityConfiguration.type,
        client_id: body.securityConfiguration.clientId,
        client_secret: body.securityConfiguration.clientSecret,
        auth_server: body.securityConfiguration.authServer,
      },
      {
        where: { datasource_id: dataSourceId },
        transaction,
      }
    );
  }

  const asset = await getAssetByDataId(dataSourceId);

  if (!asset) {
    return null;
  }

  const fields = extractPrimitiveValues(body);

  const { userInfo } = await authProvider.getUserInfo(token);

  const assetChange: AssetChangeType = {
    user_id: userInfo.sub,
    action: ActionType.UPDATE,
    fields,
  };

  const dataLayerLineages = (
    await Promise.all(
      (dataSource.dataValues.DataLayers ?? []).map(async (data) => {
        const lineage = await getAssetByDataId(data.id);
        return lineage
          ? {
              asset_id: lineage.dataValues.id,
              relation: RelationType.CHILD,
            }
          : null;
      })
    )
  ).filter(Boolean) as AssetLineageType[];

  const municipalityLineages = (
    await Promise.all(
      (dataSource.dataValues.Municipalities ?? []).map(async (data) => {
        const lineage = await getAssetByDataId(data.id);
        return lineage
          ? {
              asset_id: lineage.dataValues.id,
              relation: RelationType.CHILD,
            }
          : null;
      })
    )
  ).filter(Boolean) as AssetLineageType[];

  const assetLineage: AssetLineageType[] = [
    ...dataLayerLineages.filter(Boolean),
    ...municipalityLineages.filter(Boolean),
  ];

  await updateAsset(
    asset.dataValues.id,
    assetChange,
    assetLineage,
    transaction
  );

  return getDataSourceByIdService(dataSourceId);
}

import { col, fn, Op, where } from 'sequelize';
import { DataLayer } from '../models/dataLayer.model.js';
import { DataSource } from '../models/dataSource.model.js';
import { Municipality } from '../models/municipality.model.js';
import { SecurityConfiguration as SecurityConfigModel } from '../models/securityConfiguration.model.js';
import { SourceConfiguration as SourceConfigModel } from '../models/sourceConfiguration.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import { AssetsType } from '../types/asset.type.js';
import {
  DataSourceBody,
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
import { insertAsset, updateAssetWithLineage } from './asset.service.js';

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

  const findDataSourceByName = await getDataSourceByNameService(name);

  if (findDataSourceByName) {
    throw new Error('Data source name already exists');
  }

  const sourceConfig = await SourceConfigModel.create(
    {
      datasource_id: dataSource.dataValues.id,
      source_type_id: sourceConfiguration.type,
      url: sourceConfiguration.url,
      headers: sourceConfiguration.headers,
    },
    { transaction }
  );

  const securityConfigData: any = {
    datasource_id: dataSource.dataValues.id,
    security_type_id: securityConfiguration.type,
    headers: securityConfiguration.headers,
  };

  if (securityConfiguration.authServer !== undefined) {
    securityConfigData.auth_server = securityConfiguration.authServer;
  }
  if (securityConfiguration.clientId !== undefined) {
    securityConfigData.client_id = securityConfiguration.clientId;
  }
  if (securityConfiguration.clientSecret !== undefined) {
    securityConfigData.client_secret = securityConfiguration.clientSecret;
  }

  const securityConfig = await SecurityConfigModel.create(securityConfigData, {
    transaction,
  });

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

  const { userInfo } = await authProvider.getUserInfo(token);

  const assetBody = await createAssetHandler(
    body,
    [],
    userInfo.sub,
    dataSource.dataValues,
    dataSource.dataValues.id,
    AssetsType.DATASOURCE
  );

  await insertAsset(assetBody, transaction);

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
    throw new Error('dataSource not found');
  }

  const hasAssociations =
    dataSource.Municipalities && dataSource.Municipalities.length > 0
      ? true
      : dataSource.DataLayers && dataSource.DataLayers.length > 0;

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

  const { userInfo } = await authProvider.getUserInfo(token);

  const assetsData = await deleteAssetHandler(dataSourceId, userInfo.sub);

  await updateAssetWithLineage(
    assetsData.assetId,
    assetsData.assetChange,
    assetsData.assetLineage,
    transaction
  );

  return { deleted: true };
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
    const findDataSourceByName = await getDataSourceByNameService(body.name);
    if (findDataSourceByName && findDataSourceByName.id !== dataSourceId) {
      throw new Error('Data source name already exists');
    }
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
        headers: body.sourceConfiguration.headers,
      },
      {
        where: { datasource_id: dataSourceId },
        transaction,
      }
    );
  }

  if (body.securityConfiguration) {
    const updateSecurityConfigData: any = {
      security_type_id: body.securityConfiguration.type,
      headers: body.securityConfiguration.headers,
    };

    if (body.securityConfiguration.type === SecurityType.EXTERNAL_OAUTH2) {
      updateSecurityConfigData.auth_server =
        body.securityConfiguration.authServer;
      updateSecurityConfigData.client_id = body.securityConfiguration.clientId;
      updateSecurityConfigData.client_secret =
        body.securityConfiguration.clientSecret;
    } else {
      updateSecurityConfigData.auth_server = null;
      updateSecurityConfigData.client_id = null;
      updateSecurityConfigData.client_secret = null;
    }

    await SecurityConfigModel.update(updateSecurityConfigData, {
      where: { datasource_id: dataSourceId },
      transaction,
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
    transaction
  );

  return getDataSourceByIdService(dataSourceId, token);
}

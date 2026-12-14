// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { withMunicipalScope } from '../tenancy/predicates.js';
import { col, fn, Op, where } from 'sequelize';
import { DataLayer } from '../models/dataLayer.model.js';
import { DataSource } from '../models/dataSource.model.js';
import { SecurityConfiguration as SecurityConfigModel } from '../models/securityConfiguration.model.js';
import { SourceConfiguration as SourceConfigModel } from '../models/sourceConfiguration.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import { encryptSecret, getMasterKey } from '../utils/secretsUtils.js';
import { AssetsType, RelationConfig } from '../types/asset.type.js';
import {
  DataSourceBody,
  SecurityConfiguration,
  SecurityType,
  SourceType,
} from '../types/dataSource.types.js';
import { SelectResponse } from '../types/filter.type.js';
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
import { toSelectResponse } from '../utils/response.mapper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import {
  analyzeDataSourcesDependencies,
  cascadeDeleteDataSource,
} from './deleteDependencies/deleteDataSource.service.js';

const PRIVATE_MASTER_KEY = 'PRIVATE_MASTER_KEY';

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
    if (securityConfig.clientSecret !== undefined) {
      const masterKey = getMasterKey(PRIVATE_MASTER_KEY);
      data.client_secret = encryptSecret(securityConfig.clientSecret, masterKey);
    }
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
    where: withMunicipalScope('source', where(fn('unaccent', col('name')), {
      [Op.iLike]: fn('unaccent', name),
    })),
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

    const dataSource = await DataSource.create(
      { name, attribution: body.attribution },
      { transaction: t }
    );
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
      attribution: dataSource.dataValues.attribution,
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

function buildDataSourceFilters(params: any) {
  const mainFilters = params.filter(
    (f: any) =>
      !f.field.includes('sourceConfiguration.') &&
      !f.field.includes('securityConfiguration.')
  );
  const sourceConfigFilters = params
    .filter((f: any) => f.field.startsWith('sourceConfiguration.'))
    .map((f: any) => ({
      ...f,
      field: f.field.replace('sourceConfiguration.', ''),
    }));
  const securityConfigFilters = params
    .filter((f: any) => f.field.startsWith('securityConfiguration.'))
    .map((f: any) => ({
      ...f,
      field: f.field.replace('securityConfiguration.', ''),
    }));

  return {
    mainWhere: buildQuery(mainFilters, DataSource),
    sourceConfigWhere: buildQuery(sourceConfigFilters, SourceConfigModel),
    securityConfigWhere: buildQuery(securityConfigFilters, SecurityConfigModel),
  };
}

function buildDataSourceIncludes(
  sourceConfigWhere: any,
  securityConfigWhere: any
) {
  const includes: any[] = [{ model: DataLayer, as: 'DataLayers' }];

  if (Object.keys(sourceConfigWhere).length > 0) {
    includes.push({
      model: SourceConfigModel,
      as: 'SourceConfiguration',
      where: sourceConfigWhere,
      required: true,
    });
  } else {
    includes.push({
      model: SourceConfigModel,
      as: 'SourceConfiguration',
      required: false,
    });
  }

  if (Object.keys(securityConfigWhere).length > 0) {
    includes.push({
      model: SecurityConfigModel,
      as: 'SecurityConfiguration',
      where: securityConfigWhere,
      required: true,
    });
  } else {
    includes.push({
      model: SecurityConfigModel,
      as: 'SecurityConfiguration',
      required: false,
    });
  }

  return includes;
}

async function mapDataSourceResults(
  dataSources: DataSource[],
  roles: string[]
) {
  if (roles.includes(Roles.TECHNICIAN)) {
    return Promise.all(
      dataSources.map(async (ds) => toDataSourceTechnicianResponse(ds))
    );
  }

  return Promise.all(
    dataSources.map(async (ds) => {
      const sourceConfig = ds.get('SourceConfiguration') as
        | SourceConfigModel
        | undefined;
      const securityConfig = ds.get('SecurityConfiguration') as
        | SecurityConfigModel
        | undefined;

      return toDataSourceResponse(ds, sourceConfig, securityConfig);
    })
  );
}

export async function listDataSourcesService(
  params: any,
  token: any,
  page?: number,
  pageSize?: number,
  select?: boolean
): Promise<
  | SelectResponse[]
  | any[]
  | {
      dataSources: SelectResponse[] | any[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  const { mainWhere, sourceConfigWhere, securityConfigWhere } =
    buildDataSourceFilters(params);
  const attributes = select ? ['id', 'name'] : undefined;
  const includes = select
    ? []
    : buildDataSourceIncludes(sourceConfigWhere, securityConfigWhere);
  const { roles } = await authProvider.getUserInfo(token);
  const isPaginated = page !== undefined && pageSize !== undefined;

  const queryOptions = {
    where: withMunicipalScope('source', mainWhere),
    attributes,
    include: includes,
    order: [['updated_at', 'DESC']] as [string, string][],
  };

  let dataSources: DataSource[];
  let total: number | undefined;

  if (isPaginated) {
    const { rows, count } = await DataSource.findAndCountAll({
      ...queryOptions,
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
    });
    dataSources = rows;
    total = count;
  } else {
    dataSources = await DataSource.findAll(queryOptions);
  }

  if (select) {
    const responses = dataSources.map(toSelectResponse);
    return isPaginated
      ? { dataSources: responses, total: total ?? 0, page, pageSize }
      : responses;
  }

  const mapped = await mapDataSourceResults(dataSources, roles);

  return isPaginated
    ? { dataSources: mapped, total: total ?? 0, page, pageSize }
    : mapped;
}

export async function getDataSourceByIdService(
  dataSourceId: string,
  token: any
) {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  const dataSource = await DataSource.findByPk(dataSourceId, {
    include: { model: DataLayer, as: 'DataLayers' },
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
      throw new Error('Data source not found');
    }

    if (body.name) {
      const findDataSourceByName = await getDataSourceByNameService(body.name);
      if (findDataSourceByName && findDataSourceByName.id !== dataSourceId) {
        throw new Error('Data source name already exists');
      }
    }

    if (body.name || body.attribution !== undefined) {
      const updateData: any = {};
      if (body.name) updateData.name = body.name;
      if (body.attribution !== undefined)
        updateData.attribution = body.attribution;

      await DataSource.update(updateData, {
        where: { id: dataSourceId },
        transaction: t,
      });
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
      t,
      assetsData.name
    );

    await t?.commit();
    return getDataSourceByIdService(dataSourceId, token);
  } catch (error) {
    await t?.rollback();
    throw error;
  }
}

export async function deleteDataSourceService(
  dataSourceId: string,
  token: string | undefined,
  userId: string,
  t: any
) {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  const dataSource = await DataSource.findByPk(dataSourceId, {
    transaction: t,
  });

  if (!dataSource) {
    throw new Error('dataSource not found');
  }

  const dataSourceWithDependencies =
    await analyzeDataSourcesDependencies(dataSourceId);

  if (
    dataSourceWithDependencies &&
    (dataSourceWithDependencies?.DataSource?.DataLayers?.length ?? 0) > 0
  ) {
    await cascadeDeleteDataSource(dataSourceWithDependencies, userId, t);
  }

  await SourceConfigModel.destroy({
    where: { datasource_id: dataSourceId },
    transaction: t,
  });

  await SecurityConfigModel.destroy({
    where: { datasource_id: dataSourceId },
    transaction: t,
  });

  const { userInfo } = await authProvider.getUserInfo(token);

  const relationConfigs: RelationConfig[] = [];

  const assetsData = await deleteAssetHandler(
    dataSourceId,
    userInfo.sub,
    dataSource.dataValues,
    relationConfigs
  );

  await dataSource.destroy({ transaction: t });

  await updateAssetWithLineage(
    assetsData.assetId,
    assetsData.assetChange,
    assetsData.assetLineage,
    t
  );

  return { deleted: true };
}

export async function checkDataSourceDependenciesService(dataSourceId: string) {
  if (!dataSourceId) {
    throw new Error('dataSourceId is required');
  }

  const dataSource = await DataSource.findByPk(dataSourceId);

  if (!dataSource) {
    throw new Error('Data source not found');
  }

  const dependencies = await analyzeDataSourcesDependencies(dataSourceId);

  return dependencies;
}

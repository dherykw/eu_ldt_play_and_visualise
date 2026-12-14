// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { withMunicipalScope } from '../tenancy/predicates.js';
import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { DataLayerBody } from '../types/dataLayer.types.js';
import { SelectResponse } from '../types/filter.type.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toDataLayerResponse } from '../utils/datalayer.mapper.js';
import { toSelectResponse } from '../utils/response.mapper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import {
  analyzeDataLayerDependencies,
  cascadeDeleteDataLayer,
} from './deleteDependencies/deleteDataLayer.service.js';
import { listPlotsService } from './plot.service.js';
import { Map as MapModel } from '@models/map.model.js';
import { Plot } from '@models/plot.model.js';
import { MapScope } from '../types/map.types.js';

export async function getDataLayerByNameService(name: string) {
  if (!name) {
    throw new Error('Name is required');
  }

  const dataLayer = await DataLayer.findOne({
    where: withMunicipalScope('layer', where(fn('unaccent', col('name')), {
      [Op.iLike]: fn('unaccent', name),
    })),
  });

  if (!dataLayer) {
    return null;
  }

  return dataLayer;
}

export async function createDataLayerService(
  body: DataLayerBody,
  userId: string
) {
  const transaction = await DataLayer.sequelize!.transaction();

  try {
    const findDataLayerByName = await getDataLayerByNameService(body.name);
    if (findDataLayerByName) {
      throw new Error('Data layer name already exists');
    }

    const dataSource = await DataSource.findByPk(body.dataSource);

    if (!dataSource) {
      throw new Error('DataSource not found');
    }

    const dataLayer = await DataLayer.create(
      {
        name: body.name,
        datasource_id: body.dataSource,
        owner_id: userId,
        type: body.type,
        configuration: body.configuration,
      },
      { transaction }
    );

    const relationConfigs: RelationConfig[] = [
      { relationName: 'datasource_id', relationType: RelationType.USES },
    ];

    const assetBody = await createAssetHandler(
      body,
      relationConfigs,
      userId,
      dataLayer.dataValues,
      dataLayer.dataValues.id,
      AssetsType.DATALAYER
    );

    await insertAsset(assetBody, transaction);

    await transaction.commit();

    return toDataLayerResponse(dataLayer, dataSource);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function getDataLayerByIdService(dataLayerId: string) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  const dataLayer = await DataLayer.findByPk(dataLayerId, {
    include: [
      {
        model: DataSource,
        as: 'datasource',
      },
    ],
  });

  if (!dataLayer) {
    throw new Error('DataLayer not found for the provided dataLayerId');
  }

  return toDataLayerResponse(dataLayer, (dataLayer as any).datasource);
}

function buildDataLayerFilters(filters: any) {
  return buildQuery(filters, DataLayer);
}

function buildDataLayerIncludes() {
  return [
    {
      model: DataSource,
      as: 'datasource',
    },
  ];
}

export async function listDataLayersService(
  filters: any,
  page?: number,
  pageSize?: number,
  select?: boolean
): Promise<
  | SelectResponse[]
  | any[]
  | {
      dataLayers: SelectResponse[] | any[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  const whereClause = buildDataLayerFilters(filters);
  const attributes = select ? ['id', 'name'] : undefined;
  const includes = select ? [] : buildDataLayerIncludes();
  const isPaginated = page !== undefined && pageSize !== undefined;

  const queryOptions = {
    where: withMunicipalScope('layer', whereClause),
    attributes,
    include: includes,
    order: [['updated_at', 'DESC']] as [string, string][],
  };

  let dataLayers: DataLayer[];
  let total: number | undefined;

  if (isPaginated) {
    const { rows, count } = await DataLayer.findAndCountAll({
      ...queryOptions,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    dataLayers = rows;
    total = count;
  } else {
    dataLayers = await DataLayer.findAll(queryOptions);
  }

  if (!dataLayers || dataLayers.length === 0) {
    return isPaginated ? { dataLayers: [], total: 0, page, pageSize } : [];
  }

  if (select) {
    const responses = dataLayers.map(toSelectResponse);
    return isPaginated
      ? { dataLayers: responses, total: total!, page, pageSize }
      : responses;
  }

  const dataLayersWithPlots = await Promise.all(
    dataLayers.map(async (dataLayer) => {
      const plots = await listPlotsService(dataLayer.dataValues.id, []);
      const plotsCount = Array.isArray(plots)
        ? plots.length
        : plots.plots.length;

      return {
        ...toDataLayerResponse(dataLayer, (dataLayer as any).datasource),
        plotsCount,
      };
    })
  );

  return isPaginated
    ? { dataLayers: dataLayersWithPlots, total: total!, page, pageSize }
    : dataLayersWithPlots;
}

export function buildUpdateData(body: DataLayerBody): Partial<DataLayer> {
  const updateData: Partial<DataLayer> = {};

  if (body.name) updateData.name = body.name;
  if (body.dataSource) updateData.datasource_id = body.dataSource;
  if (body.type) updateData.type = body.type;
  if (body.configuration) updateData.configuration = body.configuration;

  return updateData;
}

async function validateNameUniqueness(
  body: DataLayerBody,
  currentDataLayer: DataLayer
): Promise<void> {
  if (body.name && body.name !== currentDataLayer.name) {
    const findDataLayerByName = await getDataLayerByNameService(body.name);
    if (findDataLayerByName) {
      throw new Error('Data layer name already exists');
    }
  }
}

export async function updateDataLayerService(
  dataLayerId: string,
  body: DataLayerBody,
  userId: string,
  transaction: any
) {
  const dataLayer = await DataLayer.findByPk(dataLayerId);

  if (!dataLayer) {
    throw new Error('DataLayer not found');
  }

  await validateNameUniqueness(body, dataLayer);

  try {
    const dataSource = await DataSource.findByPk(body.dataSource);

    if (!dataSource) {
      throw new Error('DataSource not found');
    }

    const updateData = buildUpdateData(body);

    await dataLayer.update(updateData, { transaction });

    const dataLayerWithRelations = await getDataLayerByIdService(dataLayerId);
    const relationConfigs: RelationConfig[] = [
      { relationName: 'dataSource', relationType: RelationType.USES },
    ];

    const assetsData = await updateAssetHandler(
      body,
      dataLayerId,
      userId,
      dataLayerWithRelations,
      relationConfigs
    );

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      transaction,
      assetsData.name
    );

    await transaction.commit();

    return await getDataLayerByIdService(dataLayerId);
  } catch (err) {
    throw new Error(
      `Failed to update data layer: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

export async function deleteDataLayerService(
  dataLayerId: string,
  userId: string,
  t: any
) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId);

    if (!dataLayer) {
      throw new Error('DataLayer not found');
    }

    const dataLayerWithDependencies =
      await analyzeDataLayerDependencies(dataLayerId);

    if (
      dataLayerWithDependencies &&
      ((dataLayerWithDependencies?.DataLayer?.Maps?.length ?? 0) > 0 ||
        (dataLayerWithDependencies?.DataLayer?.Plots?.length ?? 0) > 0)
    ) {
      await cascadeDeleteDataLayer(
        dataLayerWithDependencies.DataLayer,
        userId,
        t
      );
    }

    const relationConfigs: RelationConfig[] = [
      { relationName: 'datasource_id', relationType: RelationType.USES },
    ];

    const assetsData = await deleteAssetHandler(
      dataLayerId,
      userId,
      dataLayer.dataValues,
      relationConfigs
    );

    await dataLayer.destroy({ transaction: t });

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      t
    );
    return true;
  } catch (error) {
    throw new Error(
      `Failed to delete data layer: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function checkDataLayerDependenciesService(dataLayerId: string) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  const dataLayer = await DataLayer.findByPk(dataLayerId);

  if (!dataLayer) {
    throw new Error('Data layer not found');
  }

  const dependencies = await analyzeDataLayerDependencies(dataLayerId);

  return dependencies;
}

export async function getMapsUsingDataLayer(
  dataLayerId: string
): Promise<
  Array<{
    id: string;
    scope: MapScope;
    owner: string;
    restricted_read?: string[];
    restricted_write?: string[];
  }>
> {
  const mapsUsingLayer = await MapModel.findAll({
    where: {
      [Op.or]: [
        { style_url: dataLayerId },
        { '$DataLayers.id$': dataLayerId },
        { '$Plots.data_layer_id$': dataLayerId },
      ],
    },
    include: [
      {
        model: DataLayer,
        as: 'DataLayers',
        through: { attributes: [] },
        required: false,
      },
      {
        model: Plot,
        as: 'Plots',
        through: { attributes: [] },
        required: false,
      },
    ],
    attributes: [
      'id',
      'scope_type',
      'owner_id',
      'restricted_read',
      'restricted_write',
    ],
    });

  return mapsUsingLayer.map((map) => ({
    id: map.id,
    scope: map.scope_type as MapScope,
    owner: map.owner_id,
    restricted_read: map.restricted_read ?? undefined,
    restricted_write: map.restricted_write ?? undefined,
  }));
}

import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { Municipality } from '@models/municipality.model.js';
import { col, fn, Op, where } from 'sequelize';
import { DatalayerScope } from '../models/dataLayerScope.model.js';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { DataLayerBody } from '../types/dataLayer.types.js';
import {
  DataLayerWithScope,
  DataLayerWithScopeMunicipality,
} from '../types/dataLayerScope.type.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toDataLayerResponse } from '../utils/datalayer.mapper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import { listPlotsService } from './plot.service.js';

export async function getDataLayerByNameService(name: string) {
  if (!name) {
    throw new Error('Name is required');
  }

  const dataLayer = await DataLayer.findOne({
    where: where(fn('unaccent', col('name')), {
      [Op.iLike]: fn('unaccent', name),
    }),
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

    const municipality = await Municipality.findByPk(body.scope.municipality);

    if (!municipality) {
      throw new Error('Municipality not found');
    }

    const scope = await DatalayerScope.create(
      {
        scope_type: body.scope.type,
        municipality_id: body.scope.municipality,
      },
      { transaction }
    );

    const dataLayer = await DataLayer.create(
      {
        name: body.name,
        datasource_id: body.dataSource,
        owner_id: userId,
        scope_id: scope.dataValues.id,
        type: body.type,
        configuration: body.configuration,
      },
      { transaction }
    );

    const relationConfigs: RelationConfig[] = [
      { relationName: 'datasource_id', relationType: RelationType.PARENT },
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

    return toDataLayerResponse(dataLayer, scope, dataSource, municipality);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function getDataLayerByIdService(dataLayerId: string) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  const dataLayer = (await DataLayer.findByPk(dataLayerId, {
    include: [
      {
        model: DatalayerScope,
        as: 'scope',
        include: [
          {
            model: Municipality,
            as: 'municipality',
          },
        ],
      },
      {
        model: DataSource,
        as: 'datasource',
      },
    ],
  })) as DataLayerWithScopeMunicipality;

  if (!dataLayer) {
    return null;
  }

  return toDataLayerResponse(
    dataLayer,
    dataLayer.scope,
    dataLayer.datasource,
    dataLayer.scope.municipality
  );
}

export async function listDataLayersService(filters: any) {
  const filter = buildQuery(filters, DataLayer);

  const dataLayers = (await DataLayer.findAll({
    where: filter,
    include: [
      {
        model: DatalayerScope,
        as: 'scope',
        include: [
          {
            model: Municipality,
            as: 'municipality',
          },
        ],
      },
      {
        model: DataSource,
        as: 'datasource',
      },
    ],
  })) as DataLayerWithScopeMunicipality[];

  if (!dataLayers || dataLayers.length === 0) {
    return [];
  }

  const dataLayersWithPlots = await Promise.all(
    dataLayers.map(async (dataLayer) => {
      const plots = await listPlotsService(dataLayer.dataValues.id, []);
      const plotsCount = plots.length;

      return {
        ...toDataLayerResponse(
          dataLayer,
          dataLayer.scope,
          dataLayer.datasource,
          dataLayer.scope.municipality
        ),
        plotsCount,
      };
    })
  );

  return dataLayersWithPlots;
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
  const dataLayer = await DataLayer.findByPk(dataLayerId, {
    include: [{ model: DatalayerScope, as: 'scope' }],
  });

  if (!dataLayer) {
    throw new Error('DataLayer not found');
  }

  await validateNameUniqueness(body, dataLayer);

  try {
    const dataSource = await DataSource.findByPk(body.dataSource);

    if (!dataSource) {
      throw new Error('DataSource not found');
    }

    const municipality = await Municipality.findByPk(body.scope.municipality);

    if (!municipality) {
      throw new Error('Municipality not found');
    }

    const updateData = buildUpdateData(body);

    await dataLayer.update(updateData, { transaction });

    if (body.scope) {
      const scope = await DatalayerScope.findByPk(dataLayer.scope_id, {});

      if (scope) {
        await scope.update(
          {
            scope_type: body.scope.type,
            municipality_id: body.scope.municipality,
          },
          { transaction }
        );
      } else {
        if (!body.scope?.municipality) {
          throw new Error('Municipality is required');
        }

        const newScope = await DatalayerScope.create(
          {
            scope_type: body.scope.type,
            municipality_id: body.scope.municipality,
          },
          { transaction }
        );

        await dataLayer.update(
          { scope_id: newScope.dataValues.id },
          { transaction }
        );
      }
    }

    const dataLayerWithRelations = await getDataLayerByIdService(dataLayerId);
    const relationConfigs: RelationConfig[] = [
      { relationName: 'DataSources', relationType: RelationType.PARENT },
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
      transaction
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
  userId: string
) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  const t = await DataLayer.sequelize?.transaction();
  try {
    const dataLayer = (await DataLayer.findByPk(dataLayerId, {
      include: [{ model: DatalayerScope, as: 'scope' }],
    })) as DataLayerWithScope;

    if (!dataLayer) {
      throw new Error('DataLayer not found');
    }

    await dataLayer.destroy({ transaction: t });
    if (dataLayer.scope) {
      await dataLayer.scope.destroy({ transaction: t });
    }

    const assetsData = await deleteAssetHandler(dataLayerId, userId);

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      t
    );
    await t?.commit();
    return true;
  } catch (error) {
    await t?.rollback();
    throw new Error(
      `Failed to delete data layer: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

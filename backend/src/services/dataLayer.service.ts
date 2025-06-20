import { DataLayer } from '@models/dataLayer.model.js';
import { DatalayerScope } from '../models/dataLayerScope.model.js';
import { DataLayerBody } from '../types/dataLayer.types.js';
import { DataLayerWithScope } from '../types/dataLayerScope.type.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toDataLayerResponse } from '../utils/datalayer.mapper.js';

export async function createDataLayerService(body: DataLayerBody) {
  const transaction = await DataLayer.sequelize!.transaction();

  try {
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
        owner_id: body.owner,
        scope_id: scope.id,
        type: body.type,
        configuration: body.configuration,
      },
      { transaction }
    );

    await transaction.commit();

    return toDataLayerResponse(dataLayer, scope);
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
    include: [{ model: DatalayerScope, as: 'scope' }],
  })) as DataLayerWithScope;

  if (!dataLayer) {
    return null;
  }

  return toDataLayerResponse(dataLayer, dataLayer.scope);
}

export async function listDataLayersService(filters: any) {
  const filter = buildQuery(filters, DataLayer);

  const dataLayers = (await DataLayer.findAll({
    where: filter,
    include: [
      {
        model: DatalayerScope,
        as: 'scope',
      },
    ],
  })) as DataLayerWithScope[];

  if (!dataLayers || dataLayers.length === 0) {
    return [];
  }

  return dataLayers.map((dataLayer) =>
    toDataLayerResponse(dataLayer, dataLayer.scope)
  );
}

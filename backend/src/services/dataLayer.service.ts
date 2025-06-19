import { DataLayer } from '@models/dataLayer.model.js';
import { DatalayerScope } from '../models/dataLayerScope.model.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toDataLayerResponse } from '../utils/datalayer.mapper.js';

export async function createDataLayerService(body: any) {
  const scope = await DatalayerScope.create({
    scope_type: body.scope.type,
    municipality_id: body.scope.municipality,
  });

  const dataLayer = await DataLayer.create({
    name: body.name,
    datasource_id: body.dataSource,
    owner_id: body.owner,
    scope_id: scope.dataValues.id,
    type: body.type,
    configuration: body.configuration,
  });

  return toDataLayerResponse(dataLayer, scope);
}

export async function getDataLayerByIdService(dataLayerId: string) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  const dataLayer = await DataLayer.findByPk(dataLayerId, {
    include: [
      {
        model: DatalayerScope,
        as: 'scope',
      },
    ],
  });

  if (!dataLayer) {
    return null;
  }

  return toDataLayerResponse(dataLayer, (dataLayer as any).scope);
}

export async function listDataLayersService(filters: any) {
  const filter = buildQuery(filters, DataLayer);

  const dataLayers = await DataLayer.findAll({
    where: filter,
    include: [
      {
        model: DatalayerScope,
        as: 'scope',
      },
    ],
  });

  if (!dataLayers || dataLayers.length === 0) {
    return [];
  }

  return dataLayers.map((dataLayer) =>
    toDataLayerResponse(dataLayer, (dataLayer as any).scope)
  );
}

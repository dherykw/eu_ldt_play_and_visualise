import { DataLayer } from '@models/dataLayer.model.js';
import { Map } from '@models/map.model.js';
import { MapDatalayer } from '@models/mapDatalayer.model.js';
import { MapPlot } from '@models/mapPlot.model.js';
import { Plot } from '@models/plot.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { MapBody, MapWithDataLayerPlot } from '../types/map.types.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toMapResponse } from '../utils/maps.mapper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';

export async function createMapService(body: MapBody, userId: string) {
  const transaction = await Map.sequelize!.transaction();

  try {
    const map = await Map.create(
      {
        name: body.name,
        owner_id: userId,
        scope_type: body.scope,
        description: body.description,
        style_url: body.style_url,
      },
      { transaction }
    );

    if (body.layers.length > 0) {
      const layerIds: string[] = body.layers.map((layer) => layer.id.trim());

      const existingDataLayers = await DataLayer.findAll({
        where: { id: { [Op.in]: layerIds } },
      });

      const validLayerIds = new Set(
        existingDataLayers.map((dl) => dl.dataValues.id)
      );

      const mapDataLayerEntries = body.layers
        .filter((layer) => validLayerIds.has(layer.id.trim()))
        .map((layer) => ({
          map_id: map.dataValues.id,
          datalayer_id: layer.id.trim(),
          configuration: layer.configuration,
        }));

      if (mapDataLayerEntries.length > 0) {
        await MapDatalayer.bulkCreate(mapDataLayerEntries, { transaction });
      }
    }

    if (body.plots.length > 0) {
      const plotIds: string[] = body.plots.map((plot) => plot.id.trim());

      const existingPlots = await Plot.findAll({
        where: { id: { [Op.in]: plotIds } },
      });

      const validPlotIds = new Set(existingPlots.map((plot) => plot.id));

      const mapPlotEntries = body.plots
        .filter((plot) => validPlotIds.has(plot.id.trim()))
        .map((plot) => ({
          map_id: map.id,
          plot_id: plot.id.trim(),
          configuration: plot.configuration,
        }));

      if (mapPlotEntries.length > 0) {
        await MapPlot.bulkCreate(mapPlotEntries, { transaction });
      }
    }

    const relationConfigs: RelationConfig[] = [
      { relationName: 'DataLayers', relationType: RelationType.CHILD },
      { relationName: 'Plots', relationType: RelationType.CHILD },
    ];

    const assetBody = await createAssetHandler(
      body,
      relationConfigs,
      userId,
      map.dataValues,
      map.dataValues.id,
      AssetsType.MAP
    );

    const fullMap = await map.reload({
      include: [
        {
          model: DataLayer,
          as: 'DataLayers',
        },
        {
          model: Plot,
          as: 'Plots',
        },
      ],
      transaction,
    });

    await insertAsset(assetBody, transaction);

    await transaction.commit();

    return toMapResponse(fullMap);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function getMapByIdService(mapId: string) {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const map = (await Map.findByPk(mapId, {
    include: [
      { model: DataLayer, as: 'DataLayers' },
      { model: Plot, as: 'Plots' },
    ],
  })) as MapWithDataLayerPlot;

  if (!map) {
    return null;
  }

  return toMapResponse(map);
}

export async function listMapsService(filters: any) {
  const filter = buildQuery(filters, Map);

  const maps = (await Map.findAll({
    where: filter,
    include: [
      { model: DataLayer, as: 'DataLayers' },
      { model: Plot, as: 'Plots' },
    ],
  })) as MapWithDataLayerPlot[];

  if (!maps || maps.length === 0) {
    return [];
  }

  return maps.map((map) => toMapResponse(map));
}

export function buildUpdateData(body: MapBody): Partial<Map> {
  const updateData: Partial<Map> = {};

  if (body.name) updateData.name = body.name;
  if (body.scope) updateData.scope_type = body.scope;
  if (body.description) updateData.description = body.description;
  if (body.style_url) updateData.style_url = body.style_url;

  return updateData;
}

export async function updateMapService(
  mapId: string,
  body: MapBody,
  userId: string,
  transaction: any
) {
  const map = await Map.findByPk(mapId, {
    include: [
      { model: DataLayer, as: 'DataLayers' },
      { model: Plot, as: 'Plots' },
    ],
  });

  if (!map) {
    throw new Error('map not found');
  }

  try {
    const updateData = buildUpdateData(body);

    await map.update(updateData, { transaction });

    const MapWithRelations = await getMapByIdService(mapId);
    const relationConfigs: RelationConfig[] = [
      { relationName: 'DataLayers', relationType: RelationType.CHILD },
      { relationName: 'Plots', relationType: RelationType.CHILD },
    ];

    const assetsData = await updateAssetHandler(
      body,
      mapId,
      userId,
      MapWithRelations,
      relationConfigs
    );

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      transaction
    );

    await transaction.commit();

    return await getMapByIdService(mapId);
  } catch (err) {
    throw new Error(
      `Failed to update map: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

export async function deleteMapService(mapId: string, userId: string) {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const t = await Map.sequelize?.transaction();
  try {
    const map = (await Map.findByPk(mapId, {
      include: [
        { model: DataLayer, as: 'DataLayers' },
        { model: Plot, as: 'Plots' },
      ],
    })) as MapWithDataLayerPlot;

    if (!map) {
      await t?.rollback();
      throw new Error('map not found');
    }

    await map.destroy({ transaction: t });

    const assetsData = await deleteAssetHandler(mapId, userId);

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
      `Failed to delete map: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function getMapByNameService(name: string) {
  if (!name) {
    throw new Error('Name is required');
  }

  const map = await Map.findOne({
    where: where(fn('unaccent', col('name')), {
      [Op.iLike]: fn('unaccent', name),
    }),
  });

  if (!map) {
    return null;
  }

  return map;
}

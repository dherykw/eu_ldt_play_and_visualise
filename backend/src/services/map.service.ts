// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import { withMunicipalScope } from '../tenancy/predicates.js';
import { DataLayer } from '@models/dataLayer.model.js';
import { Map } from '@models/map.model.js';
import { MapDatalayer, MapDatalayerAttributes } from '@models/mapDatalayer.model.js';
import { MapPlot } from '@models/mapPlot.model.js';
import { Municipality } from '@models/municipality.model.js';
import { Plot } from '@models/plot.model.js';
import { Report } from '@models/report.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import {
  IMapLayerDependenciesResponse,
  IMapPlotDependenciesResponse,
} from '../types/deleteDependencies.types.js';
import { FilterParams, SelectResponse } from '../types/filter.type.js';
import {
  MapBody,
  MapLayersPlots,
  MapScope,
  MapWithDataLayerPlot,
} from '../types/map.types.js';
import { Roles } from '../types/roles.enum.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildScopedFilters } from '../utils/buildQueryFilter.js';
import {
  processMapLayerDependencies,
  processMapPlotDependencies,
} from '../utils/deleteDependencies/processDependencieshelper.js';
import { generateMapImage } from '../utils/generateMapImage.js';
import { MapResponse, toMapListResponse, toMapResponse } from '../utils/maps.mapper.js';
import { toSelectResponse } from '../utils/response.mapper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import { getDataLayerByIdService } from './dataLayer.service.js';
import {
  analyzeMapDependencies,
  cascadeDeleteMap,
} from './deleteDependencies/deleteMap.service.js';

export async function hasReportsActions(
  mapId: string,
  userRoles: string[]
): Promise<boolean> {
  const isAdminOrTechnician = userRoles.includes(Roles.ADMIN) || userRoles.includes(Roles.TECHNICIAN);
  
  if (isAdminOrTechnician) {
    return true;
  }

  const publicReport = await Report.findOne({
    where: { map_id: mapId, scope: MapScope.PUBLIC },
    attributes: ['id'],
    raw: true,
  });

  return publicReport !== null;
}

export async function getMapByNameService(name: string) {
  if (!name) {
    throw new Error('Name is required');
  }

  const map = await Map.findOne({
    where: withMunicipalScope('map', where(fn('unaccent', col('name')), {
      [Op.iLike]: fn('unaccent', name),
    })),
  });

  if (!map) {
    return null;
  }

  return map;
}

export async function validateAndSetMunicipalities(map: Map, municipalities: string[], transaction: any) {

  if(municipalities.length === 0) {
    return;
  }
  const municipalityIds = municipalities.map((id: string) => id.trim());

  const municipalityInstances = await Municipality.findAll({
    where: { id: { [Op.in]: municipalityIds } },
    transaction,
  });
  const validMunicipalityIds = new Set(
    municipalityInstances.map((m) => m.dataValues.id)
  );

  const invalidMunicipalityIds = municipalityIds.filter(
    (id) => !validMunicipalityIds.has(id)
  );
  if (invalidMunicipalityIds.length > 0) {
    throw new Error('Municipalities not found');
  }

  await map.setMunicipalities(municipalityInstances, { transaction });
}

export async function validateAndCreateMapLayers(map: Map, layers: MapBody['layers'], transaction: any) {
  if (layers.length === 0) {
    return;
  }

  const layerIds: string[] = layers.map((layer) => layer.id.trim());
  const existingDataLayers = await DataLayer.findAll({
    where: { id: { [Op.in]: layerIds } },
    transaction,
  });
  const validLayerIds = new Set(
    existingDataLayers.map((dl) => dl.dataValues.id)
  );
  const invalidLayerIds = layerIds.filter((id) => !validLayerIds.has(id));
  if (invalidLayerIds.length > 0) {
    throw new Error('Layers not found');
  }

  const mapDataLayerEntries = layers
    .filter((layer) => validLayerIds.has(layer.id.trim()))
    .map((layer) => ({
      map_id: map.dataValues.id,
      datalayer_id: layer.id.trim(),
      key: layer.configuration.key,
      configuration: layer.configuration,
    }));

  if (mapDataLayerEntries.length > 0) {
    await MapDatalayer.bulkCreate(mapDataLayerEntries, { transaction });
  }

}

export async function validateAndCreateMapPlots(map: Map, plots: MapBody['plots'], transaction: any) {
  if (plots.length === 0) {
    return;
  }

  const plotIds: string[] = plots.map((plot) => plot.id.trim());

      const existingPlots = await Plot.findAll({
        where: { id: { [Op.in]: plotIds } },
        transaction,
      });

      const validPlotIds = new Set(
        existingPlots.map((plot) => plot.dataValues.id)
      );

      const invalidPlotIds = plotIds.filter((id) => !validPlotIds.has(id));
      if (invalidPlotIds.length > 0) {
        throw new Error('Plots not found');
      }

      const mapPlotEntries = plots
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

export async function createMapService(body: MapBody, userId: string) {
  const transaction = await Map.sequelize!.transaction();

  if (!body || !userId) {
    throw new Error('Body and UserId are required');
  }

  try {
    const existingMapName = await getMapByNameService(body.name);
    if (existingMapName) {
      throw new Error('Map name already exists');
    }

    const checkStylerUrl = await getDataLayerByIdService(body.style_url);
    if (!checkStylerUrl) {
      throw new Error('Style URL not found');
    }

    const map = await Map.create(
      {
        name: body.name,
        owner_id: userId,
        scope_type: body.scope,
        description: body.description,
        style_url: body.style_url,
        map_image: '',
        ...(body.scope === MapScope.RESTRICTED && {
          restricted_read: body.restricted_read,
          restricted_write: body.restricted_write,
        }),
      },
      { transaction }
    );

    await validateAndSetMunicipalities(map, body.municipalities, transaction);

    await validateAndCreateMapLayers(map, body.layers, transaction);

    await validateAndCreateMapPlots(map, body.plots, transaction);

    const fullMap = await map.reload({
      include: [
        {
          model: Municipality,
          as: 'Municipalities',
          through: { attributes: [] },
        },
        {
          model: DataLayer,
          as: 'DataLayers',
          through: {
            attributes: ['id', 'configuration'],
          },
        },
        {
          model: Plot,
          as: 'Plots',
          through: {
            attributes: ['configuration'],
          },
        },
      ],
      transaction,
    });

    const relationConfigs: RelationConfig[] = [
      { relationName: 'style_url', relationType: RelationType.USES },
      { relationName: 'Municipalities', relationType: RelationType.USES },
      { relationName: 'DataLayers', relationType: RelationType.USES },
      { relationName: 'Plots', relationType: RelationType.USES },
    ];

    const assetBody = await createAssetHandler(
      body,
      relationConfigs,
      userId,
      fullMap.dataValues,
      fullMap.dataValues.id,
      AssetsType.MAP
    );

    const mapData = toMapResponse(fullMap);
    mapData.layers = body.layers;
    mapData.plots = body.plots;

    const updateData: Partial<Map> = {};
    updateData.map_image = await generateMapImage(mapData);

    await map.update(updateData, { transaction });

    const fullMapWithImage = await map.reload({
      include: [
        {
          model: DataLayer,
          as: 'DataLayers',
          through: {
            attributes: ['id', 'configuration'],
          },
        },
        {
          model: Plot,
          as: 'Plots',
          through: {
            attributes: ['configuration'],
          },
        },
        {
          model: DataLayer,
          as: 'styleDataLayer',
          attributes: ['id', 'name'],
        },
      ],
      transaction,
    });

    await insertAsset(assetBody, transaction);

    await transaction.commit();

    return toMapResponse(fullMapWithImage);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function getMapByIdService(
  mapId: string,
  userRoles?: string[]
) {
  if (!mapId) {
    throw new Error('MapId is required');
  }

  const map = await Map.findByPk(mapId, {
    include: buildMapIncludes(),
  });
  if (!map) {
    throw new Error('Map not found');
  }

  const dlRows = await Map.findAll({
    where: { id: mapId },
    include: [
      {
        model: DataLayer,
        as: 'DataLayers',
        through: { attributes: ['id', 'configuration'] },
        required: false,
      },
    ],
    raw: true,
    nest: true,
    subQuery: false,
  });

  const plotRows = await Map.findAll({
    where: { id: mapId },
    include: [
      {
        model: Plot,
        as: 'Plots',
        through: { attributes: ['configuration'] },
        required: false,
      },
    ],
    raw: true,
    nest: true,
    subQuery: false,
  });

  const response = toMapResponse(map, { dlRows, plotRows });
  
  const reportAction = await hasReportsActions(mapId, userRoles ?? []);
  response.actions.reports = reportAction;

  return response;
}

function buildMapIncludes() {
  return [
    {
      model: Municipality,
      as: 'Municipalities',
      through: { attributes: [] },
    },
    {
      model: DataLayer,
      as: 'styleDataLayer',
      attributes: ['id', 'name'],
    },
  ];
}

async function fetchMapLayersAndPlots(mapIds: string[]) {
  const [dlRows, plotRows] = await Promise.all([
    Map.findAll({
      where: { id: { [Op.in]: mapIds } },
      include: [
        {
          model: DataLayer,
          as: 'DataLayers',
          through: { attributes: ['id', 'configuration'] },
          required: false,
        },
      ],
      raw: true,
      nest: true,
      subQuery: false,
    }),
    Map.findAll({
      where: { id: { [Op.in]: mapIds } },
      include: [
        {
          model: Plot,
          as: 'Plots',
          through: { attributes: ['configuration'] },
          required: false,
        },
      ],
      raw: true,
      nest: true,
      subQuery: false,
    }),
  ]);

  return { dlRows, plotRows };
}

function groupByMapId(rows: any[]): Record<string, any[]> {
  return rows.reduce<Record<string, any[]>>((acc, row) => {
    const key = String(row.id);
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(row);
    return acc;
  }, {});
}

export async function listMapsService(
  filters: FilterParams[],
  userId: string,
  roles: string[],
  permissions: string[],
  page?: number,
  pageSize?: number,
  select?: boolean
): Promise<
  | MapResponse[]
  | SelectResponse[]
  | {
      maps: MapResponse[] | SelectResponse[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  const combinedFilter = buildScopedFilters(Map, filters, userId, roles, permissions, 'scope_type');
  const attributes = select ? ['id', 'name'] : undefined;
  const includes = select ? [] : buildMapIncludes();
  const isPaginated = page !== undefined && pageSize !== undefined;

  const queryOptions = {
    where: withMunicipalScope('map', combinedFilter),
    order: [['updated_at', 'DESC']] as [string, string][],
    attributes,
    include: includes,
  };

  let maps: MapWithDataLayerPlot[];
  let total: number | undefined;

  if (isPaginated) {
    const { rows, count } = await Map.findAndCountAll({
      ...queryOptions,
      limit: pageSize,
      offset: (page - 1) * pageSize,
      distinct: true,
    });
    maps = rows as MapWithDataLayerPlot[];
    total = count;
  } else {
    maps = (await Map.findAll(queryOptions)) as MapWithDataLayerPlot[];
  }

  if (maps.length === 0) {
    return isPaginated ? { maps: [], total: 0, page, pageSize } : [];
  }

  let mapResponses: (MapResponse | SelectResponse)[];

  if (select) {
    mapResponses = maps.map(toSelectResponse);
  } else {
    const mapIds = maps.map((m) => m.id);
    const { dlRows, plotRows } = await fetchMapLayersAndPlots(mapIds);

    const dlByMapId = groupByMapId(dlRows);
    const plotByMapId = groupByMapId(plotRows);

    mapResponses = await Promise.all(
      maps.map(async (map) => {
        const reportAction = await hasReportsActions(map.id, roles);
        return toMapListResponse(
          map,
          userId,
          roles,
          permissions,
          reportAction,
          {
            dlRows: dlByMapId[map.id] ?? [],
            plotRows: plotByMapId[map.id] ?? [],
          }
        );
      })
    );
  }

  return isPaginated
    ? { maps: mapResponses, total: total ?? 0, page, pageSize }
    : mapResponses;
}

type MapUpdateData = Omit<Partial<Map>, 'restricted_read' | 'restricted_write'> & {
  restricted_read?: string[] | null;
  restricted_write?: string[] | null;
};

export async function buildUpdateData(
  mapData: MapResponse,
  body: MapBody
): Promise<MapUpdateData> {
  const updateData: MapUpdateData = {};

  if (body.name) updateData.name = body.name;
  if (body.scope) updateData.scope_type = body.scope;
  if (body.description) updateData.description = body.description;
  if (body.style_url) updateData.style_url = body.style_url;
  
  if (body.scope === MapScope.RESTRICTED) {
    updateData.restricted_read = body.restricted_read ?? null;
    updateData.restricted_write = body.restricted_write ?? null;
  } else {
    updateData.restricted_read = null;
    updateData.restricted_write = null;
  }
  
  updateData.map_image = await generateMapImage(mapData);
  updateData.updated_at = new Date();

  return updateData;
}

type DesiredLayer = {
  datalayerid: string;
  key: string;
  configuration: any;
};

async function syncDataLayers(
  mapId: string,
  layers: MapBody['layers'],
  transaction: any
): Promise<DesiredLayer[]> {
  if (Array.isArray(layers) && layers.length === 0) {
    await MapDatalayer.destroy({ where: { map_id: mapId }, transaction });
    return [];
  }

  const current = await MapDatalayer.findAll({
    where: { map_id: mapId },
    attributes: ['id', 'datalayer_id', 'key', 'configuration'],
    raw: true,
    transaction,
  }) as unknown as MapDatalayerAttributes[];
  const currentById: Record<string, MapDatalayerAttributes> = {};
  for (const c of current) {
    currentById[c.id] = c;
  }

  const desiredList = layers.map((l) => ({
    id: l.layerId,             
    datalayerId: l.id.trim(),
    key: l.configuration?.key,
    configuration: l.configuration,
  }));

  const seenIds = new Set<string>();
  for (const d of desiredList) {
    if (d.id && seenIds.has(d.id)) {
      throw new Error(`Duplicate layer ID in payload: ${d.id}`);
    }
    if (d.id) seenIds.add(d.id);
  }

  const providedLayerIds = desiredList
    .map((d) => d.id)
    .filter((id): id is string => Boolean(id));
  const invalidLayerIds = providedLayerIds.filter((id) => !(id in currentById));
  if (invalidLayerIds.length > 0) {
    throw new Error('Layer IDs not found in this map');
  }

  const datalayerIds = [...new Set(desiredList.map((d) => d.datalayerId))];
  const existingDataLayers = await DataLayer.findAll({
    where: { id: { [Op.in]: datalayerIds } },
    attributes: ['id'],
    transaction,
  });
  const validDlIds = new Set(existingDataLayers.map((dl) => dl.dataValues.id));
  const invalidDlIds = datalayerIds.filter((id) => !validDlIds.has(id));
  if (invalidDlIds.length > 0) {
    throw new Error('Layers not found');
  }

  const desiredIds = new Set(desiredList.map((d) => d.id).filter(Boolean));

  const toDelete = current.filter((c) => !desiredIds.has(c.id));

  const toCreate = desiredList.filter((d) => !d.id || !(d.id in currentById));

  const toUpdate = desiredList.filter((d) => {
    if (!d.id || !(d.id in currentById)) return false;
    const curr = currentById[d.id];
    return (
      curr.datalayer_id !== d.datalayerId ||
      curr.key !== d.key ||
      JSON.stringify(curr.configuration) !== JSON.stringify(d.configuration)
    );
  });

  if (toDelete.length > 0) {
    await MapDatalayer.destroy({
      where: { id: { [Op.in]: toDelete.map((t) => t.id) } },
      transaction,
    });
  }

  for (const d of toUpdate) {
    await MapDatalayer.update(
      { configuration: d.configuration, datalayer_id: d.datalayerId, key: d.key },
      { where: { id: d.id, map_id: mapId }, transaction }
    );
  }

  for (const d of toCreate) {
    await MapDatalayer.create(
      { map_id: mapId, datalayer_id: d.datalayerId, key: d.key, configuration: d.configuration },
      { transaction }
    );
  }

  return desiredList.map((d) => ({
    datalayerid: d.datalayerId,
    key: d.key,
    configuration: d.configuration,
  }));
}

async function syncPlots(
  mapId: string,
  plots: MapBody['plots'],
  transaction: any,
  currentPlots: any[]
) {
  const plotIds = plots.map((p) => p.id.trim());
  const existing = await Plot.findAll({ where: { id: { [Op.in]: plotIds } } });
  const validIds = new Set(existing.map((e) => e.dataValues.id));
  const invalid = plotIds.filter((id) => !validIds.has(id));
  if (invalid.length > 0) throw new Error('Plots not found');

  const currentIds = new Set((currentPlots ?? []).map((p) => p.id));
  const newIds = new Set(plotIds);

  const toRemove = [...currentIds].filter((id) => !newIds.has(id));
  if (plots.length === 0 || toRemove.length > 0) {
    await MapPlot.destroy({
      where: { map_id: mapId },
      transaction,
    });
  }

  for (const plot of plots) {
    const updated = await MapPlot.update(
      { configuration: plot.configuration },
      {
        where: { map_id: mapId, plot_id: plot.id.trim() },
        transaction,
      }
    );

    if (updated[0] === 0) {
      await MapPlot.create(
        {
          map_id: mapId,
          plot_id: plot.id.trim(),
          configuration: plot.configuration,
        },
        { transaction }
      );
    }
  }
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
      {
        model: Municipality,
        as: 'Municipalities',
        through: { attributes: [] },
      },
    ],
  });

  if (!map) throw new Error('Map not found');

  if (body.name && body.name !== map.name) {
    const existingMapName = await getMapByNameService(body.name);
    if (existingMapName) {
      throw new Error('Map name already exists');
    }
  }

  try {
    if (body.municipalities !== undefined) {
      if (body.municipalities.length === 0) {
        await map.setMunicipalities([], { transaction });
      } else {
        await validateAndSetMunicipalities(map, body.municipalities, transaction);
      }
    }

    let dlRows;

    if (body.layers) {
      dlRows = await syncDataLayers(mapId, body.layers, transaction);
      await syncMapReportLayers(mapId, transaction);
    }

    if (body.plots) {
      await syncPlots(mapId, body.plots, transaction, map.Plots);
      await syncMapReportPlots(mapId, transaction);
    }

    const fullMap = await map.reload({
      include: [
        {
          model: Municipality,
          as: 'Municipalities',
          through: { attributes: [] },
        },
      ],
      transaction,
    });
    const mapData = toMapResponse(fullMap);
    if (dlRows) {
      const layers: MapLayersPlots[] = dlRows.map((layer) => ({
        id: layer.datalayerid,
        configuration: layer.configuration,
      }));

      mapData.layers = layers;
    }

    mapData.plots = body.plots;

    if (body.style_url) {
      mapData.style_url = body.style_url;
    }

    const updateData = await buildUpdateData(mapData, body);
    await map.update(updateData as any, { transaction });

    const mapWithRelations = await getMapByIdService(mapId);
    mapWithRelations.municipalities = mapData.municipalities;
    mapWithRelations.layers = mapData.layers;
    mapWithRelations.plots = mapData.plots;
    
    const relationConfigs: RelationConfig[] = [
      { relationName: 'style_url', relationType: RelationType.USES },
      { relationName: 'municipalities', relationType: RelationType.USES },
      { relationName: 'layers', relationType: RelationType.USES },
      { relationName: 'plots', relationType: RelationType.USES },
    ];

    const assetsData = await updateAssetHandler(
      body,
      mapId,
      userId,
      mapWithRelations,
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

    return await getMapByIdService(mapId);
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

export async function deleteMapService(mapId: string, userId: string, t: any) {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const map = await Map.findByPk(mapId, {});

  if (!map) {
    throw new Error('map not found');
  }

  const mapWithDependencies = await analyzeMapDependencies(mapId);

  if (
    mapWithDependencies &&
    ((mapWithDependencies?.Map?.Reports?.length ?? 0) > 0 ||
      (mapWithDependencies?.Map?.Plots?.length ?? 0) > 0 ||
      (mapWithDependencies?.Map?.Municipalities?.length ?? 0) > 0)
  ) {
    await cascadeDeleteMap(mapWithDependencies, userId, t);
  }

  const relationConfigs: RelationConfig[] = [];

  const assetsData = await deleteAssetHandler(
    mapId,
    userId,
    map.dataValues,
    relationConfigs
  );

  await map.destroy({ transaction: t });

  await updateAssetWithLineage(
    assetsData.assetId,
    assetsData.assetChange,
    assetsData.assetLineage,
    t
  );
  return true;
}

export async function dissasociateMapPlotService(
  mapId: string,
  t: any,
  plotId?: string
) {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const where: any = { map_id: mapId };

  if (plotId) {
    where.plot_id = plotId;
  }

  await MapPlot.destroy({ where, transaction: t });
}

export async function dissasociateMapDataLayerService(
  mapId: string,
  t: any,
  dataLayerId?: string
) {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const where: any = { map_id: mapId };

  if (dataLayerId) {
    where.datalayer_id = dataLayerId;
  }

  await MapDatalayer.destroy({ where, transaction: t });
}

export async function dissasociateMapMunicipalityService(
  mapId: string,
  t: any,
  municipalityId?: string
) {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const map = await Map.findByPk(mapId);
  if (!map) {
    throw new Error('Map not found');
  }

  if (municipalityId) {
    await map.removeMunicipality(municipalityId, { transaction: t });
  } else {
    await map.setMunicipalities([], { transaction: t });
  }
}

export async function checkMapDependenciesService(mapId: string) {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const map = await Map.findByPk(mapId);

  if (!map) {
    throw new Error('Map not found');
  }

  const dependencies = await analyzeMapDependencies(mapId);

  return dependencies;
}

export async function checkMapLayerDependenciesService(
  mapId: string,
  layerId: string
): Promise<IMapLayerDependenciesResponse | null> {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  const map = await Map.findByPk(mapId);

  if (!map) {
    throw new Error('Map not found');
  }

  const mapWithLayer = await Map.findByPk(mapId, {
    attributes: ['id', 'name', 'created_at', 'updated_at', 'style_url'],
    include: [
      {
        model: MapDatalayer,
        as: 'MapDatalayers',
        where: {
          id: layerId,
        },
        required: false,
      },
      {
        model: Report,
        as: 'Reports',
        attributes: [
          'id',
          'name',
          'layers',
          'plots',
          'created_at',
          'updated_at',
        ],
        required: false,
      },
    ],
  });

  if (!mapWithLayer?.MapDatalayers?.length) {
    return null;
  }

  const matchingDatalayer = mapWithLayer.MapDatalayers.find(
    (dl: MapDatalayer) => dl.id === layerId
  );

  if (!matchingDatalayer) {
    return null;
  }

  const datalayerId = matchingDatalayer.id;

  if (mapWithLayer.Reports && Array.isArray(mapWithLayer.Reports)) {
    const reportsWithMatches = mapWithLayer.Reports.filter((report: Report) => {
      const layers = report.layers as string[] | undefined;
      if (!layers || !Array.isArray(layers)) {
        return false;
      }
      return layers.includes(datalayerId);
    });
    mapWithLayer.Reports = reportsWithMatches;
  }

  return processMapLayerDependencies(mapWithLayer);
}

export async function checkMapPlotDependenciesService(
  mapId: string,
  plotId: string
): Promise<IMapPlotDependenciesResponse | null> {
  if (!mapId) {
    throw new Error('mapId is required');
  }

  if (!plotId) {
    throw new Error('plotId is required');
  }

  const map = await Map.findByPk(mapId);

  if (!map) {
    throw new Error('Map not found');
  }

  const mapWithPlots = await Map.findByPk(mapId, {
    attributes: ['id', 'name', 'created_at', 'updated_at', 'style_url'],
    include: [
      {
        model: Plot,
        as: 'Plots',
        attributes: [
          'id',
          'name',
          'plot_type',
          'data_layer_id',
          'created_at',
          'updated_at',
        ],
        through: { attributes: [] },
        where: {
          id: plotId,
        },
        required: false,
      },
      {
        model: Report,
        as: 'Reports',
        attributes: [
          'id',
          'name',
          'layers',
          'plots',
          'created_at',
          'updated_at',
        ],
        required: false,
      },
    ],
  });

  if (!mapWithPlots?.Plots?.length) {
    return null;
  }

  if (mapWithPlots.Reports && Array.isArray(mapWithPlots.Reports)) {
    const reportsWithMatches = mapWithPlots.Reports.filter((report: Report) => {
      const plots = report.plots as string[] | undefined;
      if (!plots || !Array.isArray(plots)) {
        return false;
      }
      return plots.includes(plotId);
    });
    mapWithPlots.Reports = reportsWithMatches;
  }

  return processMapPlotDependencies(mapWithPlots as any);
}

export async function syncMapReportLayers(
  mapId: string,
  transaction: any
): Promise<void> {
  const mapDatalayers = await MapDatalayer.findAll({
    where: { map_id: mapId },
    attributes: ['id'],
    raw: true,
    transaction,
  });

  const validDatalayerIds = new Set(mapDatalayers.map((dl) => dl.id));

  const map = await Map.findByPk(mapId, {
    include: [
      {
        model: Report,
        as: 'Reports',
        attributes: ['id', 'layers'],
        required: false,
      },
    ],
    transaction,
  });

  if (!map?.Reports) {
    return;
  }

  for (const report of map.Reports) {
    const reportLayers = report.layers as string[] | undefined;
    if (!reportLayers || !Array.isArray(reportLayers)) {
      continue;
    }

    const updatedLayers = reportLayers.filter((layerId: string) =>
      validDatalayerIds.has(layerId)
    );

    if (updatedLayers.length !== reportLayers.length) {
      const updateData: Record<string, any> = { layers: updatedLayers };

      if (updatedLayers.length === 0) {
        updateData.next_run = null;
      }

      await report.update(updateData, { transaction });
    }
  }
}

export async function syncMapReportPlots(
  mapId: string,
  transaction: any
): Promise<void> {
  const mapPlots = await MapPlot.findAll({
    where: { map_id: mapId },
    attributes: ['plot_id'],
    raw: true,
    transaction,
  });

  const validPlotIds = new Set(mapPlots.map((mp: any) => mp.plot_id));

  const map = await Map.findByPk(mapId, {
    include: [
      {
        model: Report,
        as: 'Reports',
        attributes: ['id', 'plots'],
        required: false,
      },
    ],
    transaction,
  });

  if (!map) {
    throw new Error(`Map with id ${mapId} not found`);
  }

  if (!map.Reports || map.Reports.length === 0) {
    return;
  }

  for (const report of map.Reports) {
    const reportPlots = report.plots as string[] | undefined;
    if (!reportPlots || !Array.isArray(reportPlots)) {
      continue;
    }

    const updatedPlots = reportPlots.filter((plotId: string) =>
      validPlotIds.has(plotId)
    );

    if (updatedPlots.length !== reportPlots.length) {
      const updateData: Record<string, any> = { plots: updatedPlots };

      if (updatedPlots.length === 0) {
        updateData.next_run = null;
      }

      await report.update(updateData, { transaction });
    }
  }
}

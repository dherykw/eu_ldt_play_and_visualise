// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { withMunicipalScope } from '../tenancy/predicates.js';
import { DataLayer } from '@models/dataLayer.model.js';
import { Plot, PlotAttributes } from '@models/plot.model.js';
import { Report } from '@models/report.model.js';
import { Op } from 'sequelize';
import {
  AssetsType,
  AssetWithAssociations,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { SelectResponse } from '../types/filter.type.js';
import { PlotBody } from '../types/plots.type.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toPlotResponse } from '../utils/plots.mapper.js';
import { toSelectResponse } from '../utils/response.mapper.js';
import {
  addLineage,
  getAssetByDataId,
  insertAsset,
  removeParentLineage,
  updateAssetWithLineage,
} from './asset.service.js';
import { analyzePlotDependencies } from './deleteDependencies/deletePlot.service.js';
import { Map as MapModel } from '@models/map.model.js';
import { MapScope } from '../types/map.types.js';

async function addDataLayerParentLineage(
  dataLayerId: string,
  plotId: string,
  transaction: any
) {
  const dataLayerAsset = (await getAssetByDataId(
    dataLayerId
  )) as AssetWithAssociations;
  if (dataLayerAsset) {
    await addLineage(
      dataLayerAsset.dataValues.id,
      {
        asset_id: plotId,
        relation: RelationType.PARENT,
      },
      transaction
    );
  }
}

export async function findPlotByNameService(
  datalayerId: string,
  plotName: string
) {
  if (!datalayerId) {
    throw new Error('DataLayer ID is required');
  }
  if (!plotName) {
    throw new Error('Plot name is required');
  }

  const dataLayer = await DataLayer.findByPk(datalayerId);
  if (!dataLayer) {
    throw new Error('Data layer not found');
  }

  const plot = await Plot.findOne({
    where: { data_layer_id: datalayerId, name: plotName },
  });

  if (!plot) {
    return null;
  }

  return toPlotResponse(plot.dataValues);
}

export async function createPlotService(
  body: PlotBody,
  dataLayerId: string,
  userId: string
) {
  const transaction = await DataLayer.sequelize!.transaction();

  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId);

    if (!dataLayer) {
      throw new Error('Data layer not found');
    }

    const findPlotByName = await findPlotByNameService(dataLayerId, body.name);
    if (findPlotByName) {
      throw new Error('Plot name already exists');
    }

    const plot = await Plot.create(
      {
        name: body.name,
        plot_type: body.plotType,
        owner_id: userId,
        configuration: body.configuration,
        data_layer_id: dataLayerId,
      },
      { transaction }
    );

    const relationConfigs: RelationConfig[] = [
      { relationName: 'data_layer_id', relationType: RelationType.CHILD },
    ];

    const assetBody = await createAssetHandler(
      body,
      relationConfigs,
      userId,
      plot.dataValues,
      plot.dataValues.id,
      AssetsType.PLOT
    );

    await insertAsset(assetBody, transaction);

    await addDataLayerParentLineage(dataLayerId, plot.dataValues.id, transaction);

    await transaction.commit();

    return toPlotResponse(plot.dataValues);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

function buildPlotFilters(dataLayerId: string, filters: any) {
  const filter = buildQuery(filters, Plot);
  return { data_layer_id: dataLayerId, ...filter };
}

export async function listPlotsService(
  dataLayerId: string,
  filters: any,
  page?: number,
  pageSize?: number,
  select?: boolean
): Promise<
  | SelectResponse[]
  | any[]
  | {
      plots: SelectResponse[] | any[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId);
    if (!dataLayer) {
      throw new Error('Data layer not found');
    }

    const whereClause = buildPlotFilters(dataLayerId, filters);
    const attributes = select ? ['id', 'name'] : undefined;
    const isPaginated = page !== undefined && pageSize !== undefined;

    const queryOptions = {
      where: withMunicipalScope('plot', whereClause),
      attributes,
      order: [['updated_at', 'DESC']] as [string, string][],
    };

    let plots: Plot[];
    let total: number | undefined;

    if (isPaginated) {
      const { rows, count } = await Plot.findAndCountAll({
        ...queryOptions,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      plots = rows;
      total = count;
    } else {
      plots = await Plot.findAll(queryOptions);
    }

    if (select) {
      const responses = plots.map(toSelectResponse);
      return isPaginated
        ? { plots: responses, total: total!, page, pageSize }
        : responses;
    }

    const mappedPlots = plots.map((plot) => toPlotResponse(plot.dataValues));

    return isPaginated
      ? { plots: mappedPlots, total: total!, page, pageSize }
      : mappedPlots;
  } catch (err) {
    throw new Error(
      `Failed to list plots: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

export async function listPlotByIdService(dataLayerId: string, plotId: string) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }
  if (!plotId) {
    throw new Error('plotId is required');
  }

  const dataLayer = await DataLayer.findByPk(dataLayerId);
  if (!dataLayer) {
    throw new Error('Data layer not found');
  }

  const plot = await Plot.findOne({
    where: { data_layer_id: dataLayerId, id: plotId },
  });

  if (!plot) {
    throw new Error('Plot not found for dataLayerId');
  }

  return toPlotResponse(plot.dataValues);
}

export async function updatePlotService(
  body: PlotBody,
  dataLayerId: string,
  userId: string,
  plotId: string
) {
  const transaction = await DataLayer.sequelize!.transaction();

  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }
  if (!plotId) {
    throw new Error('plotId is required');
  }

  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId);
    if (!dataLayer) {
      throw new Error('Data layer not found');
    }

    const plot = await Plot.findByPk(plotId, { transaction });
    if (!plot) {
      throw new Error('Plot not found');
    }

    if (body.name && body.name !== plot.dataValues.name) {
      const findPlotByName = await findPlotByNameService(
        dataLayerId,
        body.name
      );
      if (findPlotByName) {
        throw new Error('Plot name already exists');
      }
    }

    const updateData: Partial<PlotAttributes> = {
      name: body.name,
      plot_type: body.plotType,
      owner_id: userId,
      configuration: body.configuration,
    };

    const updatedPlot = await plot.update(updateData, { transaction });

    const relationConfigs: RelationConfig[] = [
      { relationName: 'data_layer_id', relationType: RelationType.CHILD },
    ];

    const assetsData = await updateAssetHandler(
      body,
      plotId,
      userId,
      updatedPlot.dataValues,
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

    return toPlotResponse(plot.dataValues);
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

export async function deletePlotService(
  dataLayerId: string,
  plotId: string,
  userId: string,
  transaction: any
) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }
  if (!plotId) {
    throw new Error('plotId is required');
  }

  const dataLayer = await DataLayer.findByPk(dataLayerId);
  if (!dataLayer) {
    throw new Error('Data layer not found');
  }

  const plot = await Plot.findByPk(plotId);
  if (!plot) {
    throw new Error('Plot not found');
  }

  const relationConfigs: RelationConfig[] = [
    { relationName: 'data_layer_id', relationType: RelationType.CHILD },
  ];

  const assetsData = await deleteAssetHandler(
    plotId,
    userId,
    plot.dataValues,
    relationConfigs
  );

  await plot.destroy({ transaction });

  await cleanUpReportsWithPlot(plotId, transaction);

  await updateAssetWithLineage(
    assetsData.assetId,
    assetsData.assetChange,
    assetsData.assetLineage,
    transaction
  );

  await removeParentLineage(
    dataLayerId,
    plotId,
    RelationType.PARENT,
    transaction
  );

  return true;
}

export async function checkPlotDependenciesService(
  dataLayerId: string,
  plotId: string
) {
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  if (!plotId) {
    throw new Error('plotId is required');
  }

  const dataLayer = await DataLayer.findByPk(dataLayerId);
  if (!dataLayer) {
    throw new Error('Data layer not found');
  }

  const plot = await Plot.findByPk(plotId);
  if (!plot) {
    throw new Error('Plot not found');
  }

  const dependencies = await analyzePlotDependencies(dataLayerId, plotId);

  return dependencies;
}

async function cleanUpReportsWithPlot(
  plotId: string,
  transaction: any
): Promise<void> {
  const reports = await Report.findAll({
    where: {
      plots: { [Op.contains]: [plotId] },
    },
    transaction,
  });

  for (const report of reports) {
    const updatedPlots = (report.plots ?? []).filter((id) => id !== plotId);
    await report.update({ plots: updatedPlots }, { transaction });
  }
}

export async function getMapsUsingPlot(
  plotId: string
): Promise<Array<{ id: string; scope: MapScope; owner: string }>> {
  const mapsUsingPlot = await MapModel.findAll({
    include: [
      {
        model: Plot,
        as: 'Plots',
        where: { id: plotId },
        through: { attributes: [] },
        required: true,
      },
    ],
    attributes: ['id', 'scope_type', 'owner_id'],
  });

  return mapsUsingPlot.map((map) => ({
    id: map.id,
    scope: map.scope_type as MapScope,
    owner: map.owner_id,
  }));
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { Plot, PlotAttributes } from '@models/plot.model.js';
import { Report } from '@models/report.model.js';
import { Op } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { PlotBody } from '../types/plots.type.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toPlotResponse } from '../utils/plots.mapper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import { analyzePlotDependencies } from './deleteDependencies/deletePlot.service.js';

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
    throw new Error('DataLayer not found');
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
      throw new Error('DataLayer not found');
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
      { relationName: 'data_layer_id', relationType: RelationType.PARENT },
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

    await transaction.commit();

    return toPlotResponse(plot.dataValues);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listPlotsService(
  dataLayerId: string,
  filters: any,
  page?: number,
  pageSize?: number
) {
  const filter = buildQuery(filters, Plot);
  if (!dataLayerId) {
    throw new Error('dataLayerId is required');
  }

  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId);
    if (!dataLayer) {
      throw new Error('DataLayer not found');
    }

    if (page === undefined || pageSize === undefined) {
      const plots = await Plot.findAll({
        where: { data_layer_id: dataLayerId, ...filter },
        order: [['updated_at', 'DESC']],
      });
      return plots.map((plot) => toPlotResponse(plot.dataValues));
    }

    const offset = (page - 1) * pageSize;
    const { rows, count } = await Plot.findAndCountAll({
      where: { data_layer_id: dataLayerId, ...filter },
      order: [['updated_at', 'DESC']],
      limit: pageSize,
      offset,
    });

    return {
      plots: rows.map((plot) => toPlotResponse(plot.dataValues)),
      total: count,
      page,
      pageSize,
    };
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
    throw new Error('DataLayer not found');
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
      throw new Error('DataLayer not found');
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
      { relationName: 'data_layer_id', relationType: RelationType.PARENT },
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
      transaction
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
    throw new Error('DataLayer not found');
  }

  const plot = await Plot.findByPk(plotId);
  if (!plot) {
    throw new Error('Plot not found');
  }

  await plot.destroy({ transaction });

  await cleanUpReportsWithPlot(plotId, transaction);

  const assetsData = await deleteAssetHandler(plotId, userId);

  await updateAssetWithLineage(
    assetsData.assetId,
    assetsData.assetChange,
    assetsData.assetLineage,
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
    throw new Error('DataLayer not found');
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

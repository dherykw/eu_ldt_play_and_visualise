// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Report } from '@models/report.model.js';
import { Map } from '@models/map.model.js';
import { MapDatalayer } from '@models/mapDatalayer.model.js';
import { Plot } from '@models/plot.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import {
  createAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import {
  ReportListResponse,
  ReportBody,
  ReportCreationData,
  ReportWithMapResponse,
} from '../types/report.types.js';
import {
  toReportResponse,
  toReportWithMapResponse,
} from '../utils/report.mapper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { FilterParams } from '../types/filter.type.js';

async function validateReportInput(
  mapId: string,
  body: ReportBody,
  userId: string,
  reportId?: string
): Promise<void> {
  if (!mapId) throw new Error('Map ID is required');
  if (!body) throw new Error('Body is required');
  if (!userId) throw new Error('Owner ID is required');
  if (reportId !== undefined && !reportId)
    throw new Error('Report ID is required');

  if (
    !body.name ||
    !body.description ||
    !body.scope ||
    !body.layers ||
    !body.plots ||
    !body.frecuency
  ) {
    throw new Error('Missing required fields');
  }

  if (typeof body.frecuency !== 'string' || body.frecuency.length === 0) {
    throw new Error('Invalid frecuency: must be a non-empty string');
  }
}

async function validateLayersAndPlots(
  mapId: string,
  body: ReportBody
): Promise<void> {
  if (body.layers.length > 0) {
    const mapDataLayers = await MapDatalayer.findAll({
      where: { map_id: mapId },
    });

    const validLayerKeys = new Set(mapDataLayers.map((layer) => layer.key));
    const invalidLayerKeys = body.layers.filter(
      (layerKey) => !validLayerKeys.has(layerKey)
    );

    if (invalidLayerKeys.length > 0) {
      throw new Error(`Invalid layer keys: ${invalidLayerKeys.join(', ')}`);
    }
  }

  if (body.plots.length > 0) {
    const mapPlots = await Plot.findAll({
      include: [
        {
          model: Map,
          where: { id: mapId },
          through: { attributes: [] },
        },
      ],
    });

    const validPlotIds = new Set(
      mapPlots.map((plot) => plot.dataValues?.id || plot.getDataValue('id'))
    );
    const invalidPlotIds = body.plots.filter(
      (plotId) => !validPlotIds.has(plotId)
    );

    if (invalidPlotIds.length > 0) {
      throw new Error(`Invalid plot IDs: ${invalidPlotIds.join(', ')}`);
    }
  }
}

async function createReportAssets(
  body: ReportBody,
  userId: string,
  reportData: any,
  reportId: string,
  transaction: any
): Promise<void> {
  const relationConfigs: RelationConfig[] = [
    { relationName: 'Map', relationType: RelationType.PARENT },
  ];

  const assetBody = await createAssetHandler(
    body,
    relationConfigs,
    userId,
    reportData,
    reportId,
    AssetsType.REPORT
  );

  await insertAsset(assetBody, transaction);
}

async function updateReportAssets(
  body: ReportBody,
  reportId: string,
  userId: string,
  reportData: any,
  transaction: any
): Promise<void> {
  const relationConfigs: RelationConfig[] = [
    { relationName: 'Map', relationType: RelationType.PARENT },
  ];

  const assetsData = await updateAssetHandler(
    body,
    reportId,
    userId,
    reportData,
    relationConfigs
  );

  await updateAssetWithLineage(
    assetsData.assetId,
    assetsData.assetChange,
    assetsData.assetLineage,
    transaction
  );
}

export async function getReportByNameService(name: string, mapId: string) {
  if (!name || !mapId) {
    throw new Error('Name and Map ID are required');
  }

  const report = await Report.findOne({
    where: {
      [Op.and]: [
        where(fn('unaccent', col('name')), {
          [Op.iLike]: fn('unaccent', name),
        }),
        { map_id: mapId },
      ],
    },
  });

  if (!report) {
    return null;
  }

  return report;
}

export async function createReportService(
  mapId: string,
  body: ReportBody,
  userId: string
): Promise<Report> {
  await validateReportInput(mapId, body, userId);

  const transaction = await Report.sequelize!.transaction();

  try {
    const map = await Map.findByPk(mapId);
    if (!map) throw new Error('Map not found');

    const existingReport = await getReportByNameService(body.name, mapId);
    if (existingReport) throw new Error('Report name already exists');

    await validateLayersAndPlots(mapId, body);

    const reportData: ReportCreationData = {
      name: body.name,
      description: body.description,
      map_id: mapId,
      owner_id: userId,
      scope: body.scope,
      layers: body.layers,
      plots: body.plots,
      frecuency: body.frecuency,
    };

    const report = await Report.create(reportData, { transaction });
    await createReportAssets(
      body,
      userId,
      report.dataValues,
      report.dataValues.id,
      transaction
    );
    await transaction.commit();

    return report;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listReportsService(
  filters: FilterParams[]
): Promise<ReportListResponse[]> {
  const filter = buildQuery(filters, Report);

  const reports = await Report.findAll({
    where: filter,
    order: [['createdAt', 'DESC']],
  });

  const reportsResponse: ReportListResponse[] = reports.map((report) =>
    toReportResponse(report)
  );

  return reportsResponse;
}

export async function getReportsService(
  mapId: string
): Promise<ReportListResponse[]> {
  if (!mapId) {
    throw new Error('MapId is required');
  }

  const map = await Map.findByPk(mapId);
  if (!map) {
    throw new Error('Map not found');
  }

  const reports = await Report.findAll({
    where: {
      map_id: mapId,
    },
    order: [['createdAt', 'DESC']],
  });

  const reportsResponse: ReportListResponse[] = reports.map((report) =>
    toReportResponse(report)
  );

  return reportsResponse;
}

export async function getReportByIdService(
  mapId: string,
  reportId: string
): Promise<ReportListResponse> {
  if (!mapId) {
    throw new Error('MapId is required');
  }

  if (!reportId) {
    throw new Error('ReportId is required');
  }

  const map = await Map.findByPk(mapId);
  if (!map) {
    throw new Error('Map not found');
  }

  const report = await Report.findOne({
    where: {
      id: reportId,
      map_id: mapId,
    },
  });

  if (!report) {
    throw new Error('Report not found');
  }

  return toReportResponse(report);
}

export async function getReportWithMapByIdService(
  mapId: string,
  reportId: string
): Promise<ReportWithMapResponse> {
  if (!mapId) {
    throw new Error('MapId is required');
  }

  if (!reportId) {
    throw new Error('ReportId is required');
  }

  const map = await Map.findByPk(mapId);
  if (!map) {
    throw new Error('Map not found');
  }

  const report = await Report.findOne({
    where: {
      id: reportId,
      map_id: mapId,
    },
    include: [
      {
        model: Map,
        as: 'map',
      },
    ],
  });

  if (!report) {
    throw new Error('Report not found');
  }

  return toReportWithMapResponse(report);
}

export async function updateReportService(
  mapId: string,
  reportId: string,
  body: ReportBody,
  userId: string
): Promise<Report> {
  await validateReportInput(mapId, body, userId, reportId);

  const transaction = await Report.sequelize!.transaction();

  try {
    const map = await Map.findByPk(mapId);
    if (!map) throw new Error('Map not found');

    const existingReport = await Report.findOne({
      where: { id: reportId, map_id: mapId },
    });

    if (!existingReport) throw new Error('Report not found');

    if (body.name !== existingReport.dataValues?.name) {
      const duplicateReport = await getReportByNameService(body.name, mapId);
      if (duplicateReport) throw new Error('Report name already exists');
    }

    await validateLayersAndPlots(mapId, body);

    const updateData = {
      name: body.name,
      description: body.description,
      scope: body.scope,
      layers: body.layers,
      plots: body.plots,
      frecuency: body.frecuency,
    };

    await existingReport.update(updateData, { transaction });
    await updateReportAssets(
      body,
      existingReport.dataValues.id,
      userId,
      existingReport.dataValues,
      transaction
    );
    await transaction.commit();

    return existingReport;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

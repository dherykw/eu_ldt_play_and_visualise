// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { Instance } from '@models/instance.model.js';
import { Map } from '@models/map.model.js';
import { MapDatalayer } from '@models/mapDatalayer.model.js';
import { MapPlot } from '@models/mapPlot.model.js';
import { Plot } from '@models/plot.model.js';
import { Report } from '@models/report.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { ExportParams } from '../types/export.type.js';
import { FilterParams } from '../types/filter.type.js';
import {
  ReportBody,
  ReportCreationData,
  ReportResponseData,
  ReportWithMapResponse,
} from '../types/report.types.js';
import { Roles } from '../types/roles.enum.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { calculateNextRun } from '../utils/calculateNextRun.js';
import { MapResponse } from '../utils/maps.mapper.js';
import { ReportImageInput } from '../utils/PdfBuilder.js';
import {
  toReportResponse,
  toReportWithMapResponse,
} from '../utils/report.mapper.js';
import {
  generatePdf,
  generatePlotImages,
  preparePlotConfigurations,
} from '../utils/report.utils.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import { createInstanceWithDocumentService } from './instance.service.js';
import { getMapByIdService } from './map.service.js';
import { exportMapAsImage } from './mapExport.service.js';

function sanitizeDatabaseError(error: any): Error {
  if (error instanceof Error) {
    if (
      error.message.includes('invalid input syntax') ||
      error.message.includes('violates') ||
      error.message.includes('constraint') ||
      error.message.includes('duplicate key') ||
      error.name === 'SequelizeValidationError' ||
      error.name === 'SequelizeDatabaseError' ||
      error.name === 'SequelizeUniqueConstraintError' ||
      error.name === 'SequelizeForeignKeyConstraintError'
    ) {
      return new Error('Invalid data provided');
    }
  }
  return error;
}

export function validateReportAccess(
  report: any,
  userId: string,
  userRoles: string[]
): boolean {
  const scope = report.dataValues?.scope ?? report.scope;
  const ownerId = report.dataValues?.owner_id ?? report.owner_id;
  const isAdmin = userRoles.includes(Roles.ADMIN);
  const isTechnician = userRoles.includes(Roles.TECHNICIAN);
  const isUser = userRoles.includes(Roles.USER);
  const isOwner = ownerId === userId;
  const hasAnyRole = isAdmin || isTechnician || isUser;

  if (scope === 'PUBLIC') {
    return hasAnyRole;
  }

  if (scope === 'RESTRICTED') {
    return isAdmin || isTechnician;
  }

  if (scope === 'PRIVATE') {
    return isOwner;
  }

  return false;
}

export function validateMapAccess(
  map: Map,
  userId: string,
  userRoles: string[] = []
): boolean {
  if (map.scope_type === 'PRIVATE') {
    return map.owner_id === userId;
  }

  if (map.scope_type === 'PUBLIC' || map.scope_type === 'RESTRICTED') {
    return (
      userRoles.includes(Roles.ADMIN) || userRoles.includes(Roles.TECHNICIAN)
    );
  }

  return false;
}

export async function getReportDataById(
  mapId: string,
  reportId: string
): Promise<{ report: any; map: any }> {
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

  return { report, map };
}

export async function getReportDataWithMapById(
  mapId: string,
  reportId: string
): Promise<{ report: any; map: any; mapDatalayers: any[]; mapPlots: any[] }> {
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

  const mapDatalayers = await MapDatalayer.findAll({
    where: { map_id: mapId },
  });

  const mapPlots = await MapPlot.findAll({
    where: { map_id: mapId },
  });

  const filteredMapDatalayers = mapDatalayers.filter((layer) =>
    report.dataValues?.layers?.includes(layer.id)
  );

  const result = {
    report: report.dataValues,
    map: map.dataValues,
    mapDatalayers: filteredMapDatalayers.map((layer) => layer.dataValues),
    mapPlots: mapPlots.map((plot) => plot.dataValues),
  };

  return result;
}

export async function getAllReportsData(
  mapId: string
): Promise<{ reports: any[]; map: any }> {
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
    order: [['created_at', 'DESC']],
  });

  return { reports, map };
}

export async function getAllReportsDataWithFilter(
  filters: FilterParams[]
): Promise<any[]> {
  const filter = buildQuery(filters, Report);

  const reports = await Report.findAll({
    where: filter,
    order: [['created_at', 'DESC']],
  });

  return reports;
}

async function validateLayersAndPlots(
  mapId: string,
  body: ReportBody
): Promise<void> {
  if (body.layers && body.layers.length > 0) {
    const layerIds = body.layers;

    const mapDataLayers = await MapDatalayer.findAll({
      where: {
        map_id: mapId,
        id: { [Op.in]: layerIds },
      },
    });

    const validLayerIds = new Set(mapDataLayers.map((layer) => layer.id));

    const invalidLayerIds = layerIds.filter(
      (layerId) => !validLayerIds.has(layerId)
    );

    if (invalidLayerIds.length > 0) {
      throw new Error(
        `Invalid layer IDs (not associated with this map): ${invalidLayerIds.join(
          ', '
        )}`
      );
    }
  }

  if (body.plots && body.plots.length > 0) {
    const plotIds = body.plots;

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

    const invalidPlotIds = plotIds.filter(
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
      plots: body.plots || [],
      frecuency: body.frecuency,
      next_run: calculateNextRun(body.frecuency, new Date(), null),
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
    throw sanitizeDatabaseError(error);
  }
}

function buildReportPermissionFilter(userId: string, userRoles: string[]) {
  const isAdmin = userRoles.includes(Roles.ADMIN);
  const isTechnician = userRoles.includes(Roles.TECHNICIAN);
  const isUser = userRoles.includes(Roles.USER);

  if (isAdmin || isTechnician) {
    return {
      [Op.or]: [
        { scope: 'PUBLIC' },
        { scope: 'RESTRICTED' },
        { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
      ],
    };
  }

  if (isUser) {
    return {
      [Op.or]: [
        { scope: 'PUBLIC' },
        { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
      ],
    };
  }

  return { id: { [Op.eq]: null } };
}

async function getInstanceCountByReportIds(
  reportIds: string[]
): Promise<Record<string, number>> {
  const counts = await Instance.findAll({
    attributes: ['report_id', [fn('COUNT', col('id')), 'count']],
    where: { report_id: { [Op.in]: reportIds } },
    group: ['report_id'],
    raw: true,
  });

  const countMap: Record<string, number> = {};
  counts.forEach((item: any) => {
    countMap[item.report_id] = Number.parseInt(item.count, 10);
  });

  reportIds.forEach((reportId) => {
    if (!(reportId in countMap)) {
      countMap[reportId] = 0;
    }
  });

  return countMap;
}

export async function listReportsService(
  filters: FilterParams[],
  userId: string,
  userRoles?: string[],
  page?: number,
  pageSize?: number
): Promise<
  | ReportResponseData[]
  | {
      reports: ReportResponseData[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  if (!userId) {
    throw new Error('UserId is required');
  }

  const roles = userRoles ?? [];

  const filter = buildQuery(filters, Report);
  const permissionFilter = buildReportPermissionFilter(userId, roles);

  const combinedFilter = filters
    ? { [Op.and]: [filter, permissionFilter] }
    : permissionFilter;

  let reportRows: Report[];
  let total: number | undefined;

  if (page === undefined || pageSize === undefined) {
    reportRows = await Report.findAll({
      where: combinedFilter,
      order: [['updated_at', 'DESC']],
    });
  } else {
    const offset = (page - 1) * pageSize;
    const { rows, count } = await Report.findAndCountAll({
      where: combinedFilter,
      order: [['updated_at', 'DESC']],
      limit: pageSize,
      offset,
    });
    reportRows = rows;
    total = count;
  }

  const reportIds = reportRows.map((report) => report.dataValues.id);
  const instanceCounts = await getInstanceCountByReportIds(reportIds);

  const reportsResponse: ReportResponseData[] = reportRows.map((report) => {
    const reportId = report.dataValues.id;
    const instanceCount = instanceCounts[reportId] ?? 0;
    return toReportResponse(report, instanceCount);
  });

  if (page !== undefined && pageSize !== undefined) {
    return { reports: reportsResponse, total: total!, page, pageSize };
  }

  return reportsResponse;
}

export async function getReportsService(
  mapId: string,
  userId: string,
  userRoles?: string[]
): Promise<ReportResponseData[]> {
  if (!userId) {
    throw new Error('UserId is required');
  }

  if (!mapId) {
    throw new Error('MapId is required');
  }

  const roles = userRoles ?? [Roles.ADMIN];
  const permissionFilter = buildReportPermissionFilter(userId, roles);

  const filteredReports = await Report.findAll({
    where: {
      [Op.and]: [{ map_id: mapId }, permissionFilter],
    },
    order: [['created_at', 'DESC']],
  });

  const reportsResponse: ReportResponseData[] = filteredReports.map((report) =>
    toReportResponse(report)
  );

  return reportsResponse;
}

export async function getReportByIdService(
  mapId: string,
  reportId: string,
  userId: string
): Promise<ReportResponseData> {
  if (!userId) {
    throw new Error('UserId is required');
  }

  const { report } = await getReportDataById(mapId, reportId);

  return toReportResponse(report);
}

export async function getReportWithMapAndPlotsByIdService(
  mapId: string,
  reportId: string
): Promise<ReportWithMapResponse> {
  const { report, mapDatalayers, mapPlots } = await getReportDataWithMapById(
    mapId,
    reportId
  );

  const mapInfo = toReportWithMapResponse(report, mapDatalayers, mapPlots);

  return mapInfo;
}

export async function updateReportService(
  mapId: string,
  reportId: string,
  body: ReportBody,
  userId: string,
  transaction: any,
  disableNextRun?: boolean
): Promise<Report> {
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

    const lastInstance = await Instance.findOne({
      where: { report_id: reportId },
      order: [['created_at', 'DESC']],
      attributes: ['created_at'],
      limit: 1,
      transaction,
    });

    const lastRunDateUtc = lastInstance?.created_at ?? null;

    const nextRunValue = disableNextRun
      ? null
      : calculateNextRun(
          body.frecuency,
          new Date(),
          existingReport.dataValues.next_run,
          lastRunDateUtc
        );

    const updateData = {
      name: body.name,
      description: body.description,
      scope: body.scope,
      layers: body.layers,
      plots: body.plots || [],
      frecuency: body.frecuency,
      next_run: nextRunValue,
    };

    await existingReport.update(updateData, { transaction });
    await existingReport.reload({ transaction });
    await updateReportAssets(
      body,
      existingReport.dataValues.id,
      userId,
      existingReport.dataValues,
      transaction
    );

    return existingReport;
  } catch (error) {
    throw sanitizeDatabaseError(error);
  }
}

export async function deleteReportService(
  mapId: string,
  reportId: string,
  userId: string,
  transaction: any
): Promise<boolean> {
  if (!mapId) {
    throw new Error('Map ID is required');
  }

  if (!reportId) {
    throw new Error('Report ID is required');
  }

  if (!userId) {
    throw new Error('Owner ID is required');
  }

  try {
    const map = await Map.findByPk(mapId);
    if (!map) throw new Error('Map not found');

    const report = await Report.findOne({
      where: { id: reportId, map_id: mapId },
    });

    if (!report) throw new Error('Report not found');

    await report.destroy({ transaction });

    const assetsData = await deleteAssetHandler(reportId, userId);

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      transaction
    );

    return true;
  } catch (error) {
    throw sanitizeDatabaseError(error);
  }
}

export async function generateReportWithInstanceService(
  mapId: string,
  reportId: string,
  userId: string,
  logger: { error: (message: string, error?: unknown) => void }
): Promise<Buffer> {
  const map = await getMapByIdService(mapId);
  if (!map) throw new Error('Map not found');

  if (map.owner !== userId) {
    const error = new Error('Forbidden access to private map');
    (error as any).statusCode = 403;
    throw error;
  }

  let pdfBuffer: Buffer;
  try {
    pdfBuffer = await generateReportFileService(map, reportId, new Date());
  } catch (fileError) {
    logger.error('Error generating report file', fileError);
    throw fileError;
  }

  try {
    await createInstanceWithDocumentService({ report_id: reportId }, pdfBuffer);
  } catch (instanceError) {
    logger.error('Error creating instance with document', instanceError);
  }

  return pdfBuffer;
}

export async function generateReportFileService(
  mapData: MapResponse | null,
  reportId: string,
  reportDate: Date
): Promise<Buffer> {
  const MAIN_IMAGE_DIMENSIONS = { width: 1100, height: 620 };

  if (!mapData) {
    throw new Error('Map not found');
  }

  const report = await getReportWithMapAndPlotsByIdService(
    mapData.id,
    reportId
  );

  if (!report) {
    throw new Error('Report not found');
  }

  const exportMapData: ExportParams = {
    format: 'png',
    width: MAIN_IMAGE_DIMENSIONS.width,
    height: MAIN_IMAGE_DIMENSIONS.height,
    legend: true,
    layers: report.layers,
  };

  const mapImage = await exportMapAsImage(mapData, exportMapData);

  const plotConfigurations = preparePlotConfigurations(report);
  const plotImages: ReportImageInput[] = await generatePlotImages(
    plotConfigurations,
    exportMapData.width,
    exportMapData.height
  );

  const pdfBuffer = await generatePdf(
    report,
    mapImage,
    MAIN_IMAGE_DIMENSIONS,
    reportDate,
    plotImages
  );

  return pdfBuffer;
}

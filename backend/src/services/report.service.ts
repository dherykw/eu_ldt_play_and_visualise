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
import {
  MapDatalayer,
  MapDatalayerAttributes,
} from '@models/mapDatalayer.model.js';
import { MapPlot, MapPlotAttributes } from '@models/mapPlot.model.js';
import { Plot } from '@models/plot.model.js';
import { Report, ReportAttributes } from '@models/report.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  AssetWithAssociations,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { ExportParams } from '../types/export.type.js';
import { FilterParams, SelectResponse } from '../types/filter.type.js';
import {
  ReportBody,
  ReportCreationData,
  ReportResponseData,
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
import { toReportResponse } from '../utils/report.mapper.js';
import {
  generatePdf,
  generatePlotImages,
  preparePlotConfigurations,
} from '../utils/report.utils.js';
import { toSelectResponse } from '../utils/response.mapper.js';
import {
  addLineage,
  getAssetByDataId,
  insertAsset,
  removeParentLineage,
  updateAssetWithLineage,
} from './asset.service.js';
import { createInstanceWithDocumentService } from './instance.service.js';
import { getMapByIdService } from './map.service.js';
import { exportMapAsImage } from './mapExport.service.js';

async function addMapParentLineage(
  mapId: string,
  reportId: string,
  transaction: any
) {
  const mapAsset = (await getAssetByDataId(mapId)) as AssetWithAssociations;
  if (mapAsset) {
    await addLineage(
      mapAsset.dataValues.id,
      {
        asset_id: reportId,
        relation: RelationType.PARENT,
      },
      transaction
    );
  }
}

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
  const scope = report.scope;
  const ownerId = report.owner;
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
): Promise<ReportResponseData> {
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

export async function getReportDataWithMapById(
  mapId: string,
  reportId: string
): Promise<{
  report: ReportAttributes;
  mapData: MapResponse;
  mapDatalayers: MapDatalayerAttributes[];
  mapPlots: MapPlotAttributes[];
}> {
  if (!mapId) {
    throw new Error('MapId is required');
  }

  if (!reportId) {
    throw new Error('ReportId is required');
  }

  const mapData = await getMapByIdService(mapId);
  if (!mapData) {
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
    mapData,
    mapDatalayers: filteredMapDatalayers.map((layer) => layer.dataValues),
    mapPlots: mapPlots.map((plot) => plot.dataValues),
  };

  return result;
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

async function prepareReportEntityForLineage(
  reportData: any,
  transaction: any
): Promise<any> {
  const mapDatalayers = await MapDatalayer.findAll({
    where: { id: { [Op.in]: reportData.layers ?? [] } },
    transaction,
  });

  const datalayerIds = mapDatalayers.map((mdl) => ({ id: mdl.datalayer_id }));

  return {
    ...reportData,
    layers: datalayerIds,
    plots: reportData.plots?.map((id: string) => ({ id })) ?? [],
  };
}

async function createReportAssets(
  body: ReportBody,
  userId: string,
  reportData: any,
  reportId: string,
  transaction: any
): Promise<void> {
  const relationConfigs: RelationConfig[] = [
    { relationName: 'map_id', relationType: RelationType.CHILD },
    { relationName: 'layers', relationType: RelationType.USES },
    { relationName: 'plots', relationType: RelationType.USES },
  ];

  const entityForLineage = await prepareReportEntityForLineage(
    reportData,
    transaction
  );

  const assetBody = await createAssetHandler(
    body,
    relationConfigs,
    userId,
    entityForLineage,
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
    { relationName: 'map_id', relationType: RelationType.CHILD },
    { relationName: 'layers', relationType: RelationType.USES },
    { relationName: 'plots', relationType: RelationType.USES },
  ];

  const entityForLineage = await prepareReportEntityForLineage(
    reportData,
    transaction
  );

  const assetsData = await updateAssetHandler(
    body,
    reportId,
    userId,
    entityForLineage,
    relationConfigs
  );

  await updateAssetWithLineage(
    assetsData.assetId,
    assetsData.assetChange,
    assetsData.assetLineage,
    transaction,
    assetsData.name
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

    if (map.scope_type === 'PRIVATE' && map.owner_id !== userId) {
      throw new Error('Forbidden access to private map');
    }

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

    await addMapParentLineage(mapId, report.dataValues.id, transaction);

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

  if (isAdmin || isTechnician) {
    return {
      [Op.or]: [
        { scope: 'PUBLIC' },
        { scope: 'RESTRICTED' },
        { [Op.and]: [{ scope: 'PRIVATE' }, { owner_id: userId }] },
      ],
    };
  }

  throw new Error('User must have at least one valid role');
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

function buildReportFilters(
  filters: FilterParams[],
  userId: string,
  userRoles: string[]
) {
  const filter = buildQuery(filters, Report);
  const permissionFilter = buildReportPermissionFilter(userId, userRoles);
  return { [Op.and]: [filter, permissionFilter] };
}

function buildReportIncludes() {
  return [
    {
      model: Map,
      as: 'map',
    },
  ];
}

export async function listReportsService(
  filters: FilterParams[],
  userId: string,
  userRoles?: string[],
  page?: number,
  pageSize?: number,
  select?: boolean
): Promise<
  | ReportResponseData[]
  | SelectResponse[]
  | {
      reports: ReportResponseData[] | SelectResponse[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  if (!userId) {
    throw new Error('UserId is required');
  }

  const roles = userRoles ?? [];
  const combinedFilter = buildReportFilters(filters, userId, roles);
  const attributes = select ? ['id', 'name'] : undefined;
  const includes = select ? [] : buildReportIncludes();
  const isPaginated = page !== undefined && pageSize !== undefined;

  const queryOptions = {
    where: combinedFilter,
    attributes,
    include: includes,
    order: [['updated_at', 'DESC']] as [string, string][],
  };

  let reportRows: Report[];
  let total: number | undefined;

  if (isPaginated) {
    const { rows, count } = await Report.findAndCountAll({
      ...queryOptions,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    reportRows = rows;
    total = count;
  } else {
    reportRows = await Report.findAll(queryOptions);
  }

  if (select) {
    const responses = reportRows.map(toSelectResponse);
    return isPaginated
      ? { reports: responses, total: total!, page, pageSize }
      : responses;
  }

  const reportIds = reportRows.map((report) => report.dataValues.id);
  const instanceCounts = await getInstanceCountByReportIds(reportIds);

  const reportsResponse: ReportResponseData[] = reportRows.map((report) => {
    const reportId = report.dataValues.id;
    const instanceCount = instanceCounts[reportId] ?? 0;
    const response = toReportResponse(report, instanceCount);

    if (response.map) {
      response.map.isOwner =
        (report as Report & { map?: Map }).map?.owner_id === userId;
    }

    return response;
  });

  return isPaginated
    ? { reports: reportsResponse, total: total!, page, pageSize }
    : reportsResponse;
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

  const permissionFilter = buildReportPermissionFilter(userId, userRoles ?? []);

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
  
  const report = await getReportDataById(mapId, reportId);
  return report;
}

export async function getReportWithMapAndPlotsByIdService(
  mapId: string,
  reportId: string
): Promise<ReportResponseData> {
  const { report, mapData } = await getReportDataWithMapById(mapId, reportId);

  const mapInfo = toReportResponse(report, 0, mapData);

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
      : calculateNextRun(body.frecuency, new Date(), null, lastRunDateUtc);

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

    const relationConfigs: RelationConfig[] = [
      { relationName: 'map_id', relationType: RelationType.CHILD },
    ];

    const assetsData = await deleteAssetHandler(
      reportId,
      userId,
      report.dataValues,
      relationConfigs
    );

    await report.destroy({ transaction });

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      transaction
    );

    await removeParentLineage(mapId, reportId, RelationType.PARENT, transaction);

    return true;
  } catch (error) {
    throw sanitizeDatabaseError(error);
  }
}

export async function generateReportWithInstanceService(
  mapId: string,
  reportId: string,
  logger: { error: (message: string, error?: unknown) => void }
): Promise<Buffer> {
  const map = await getMapByIdService(mapId);
  if (!map) throw new Error('Map not found');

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

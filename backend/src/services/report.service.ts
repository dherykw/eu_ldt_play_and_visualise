import { Report } from '@models/report.model.js';
import { Map } from '@models/map.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { createAssetHandler } from '../utils/assetHelper.js';
import { insertAsset } from './asset.service.js';
import {
  ReportListResponse,
  ReportBody,
  ReportCreationData,
} from '../types/report.types.js';
import { toReportResponse } from '../utils/report.mapper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { FilterParams } from '../types/filter.type.js';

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
  body: ReportBody
): Promise<Report> {
  if (!mapId) {
    throw new Error('Map ID is required');
  }

  if (!body) {
    throw new Error('Request body is required');
  }

  if (
    !body.name ||
    !body.description ||
    !body.owner ||
    !body.recurrence ||
    !body.template
  ) {
    throw new Error(
      'Missing required fields: name, description, owner, recurrence, and template are required'
    );
  }

  const transaction = await Report.sequelize!.transaction();

  try {
    const map = await Map.findByPk(mapId);
    if (!map) throw new Error(`Map with ID '${mapId}' not found`);

    const existingReport = await getReportByNameService(body.name, mapId);
    if (existingReport) {
      throw new Error(
        `A report with the name '${body.name}' already exists in this map`
      );
    }

    const reportData: ReportCreationData = {
      name: body.name,
      description: body.description,
      map_id: mapId,
      owner_id: body.owner,
      recurrence: body.recurrence,
      template: body.template,
      content: body.content ?? {},
      configuration: body.configuration ?? {},
    };

    const report = await Report.create(reportData, { transaction });

    const relationConfigs: RelationConfig[] = [
      { relationName: 'Map', relationType: RelationType.PARENT },
    ];

    const assetBody = await createAssetHandler(
      body,
      relationConfigs,
      body.owner,
      report.dataValues,
      report.dataValues.id,
      AssetsType.REPORT
    );

    await insertAsset(assetBody, transaction);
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
    throw new Error('Map ID is required');
  }

  const map = await Map.findByPk(mapId);
  if (!map) {
    throw new Error(`Map with ID '${mapId}' not found`);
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
    throw new Error('Map ID is required');
  }

  if (!reportId) {
    throw new Error('Report ID is required');
  }

  const map = await Map.findByPk(mapId);
  if (!map) {
    throw new Error(`Map with ID '${mapId}' not found`);
  }

  const report = await Report.findOne({
    where: {
      id: reportId,
      map_id: mapId,
    },
  });

  if (!report) {
    throw new Error(
      `Report with ID '${reportId}' not found for map '${mapId}'`
    );
  }

  return toReportResponse(report);
}

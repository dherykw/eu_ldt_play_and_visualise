import { Report } from '@models/report.model.js';
import { Map } from '@models/map.model.js';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { createAssetHandler } from '../utils/assetHelper.js';
import { insertAsset } from './asset.service.js';
import { ReportListResponse, ReportListQuery } from '../types/report.types.js';
import { toReportResponse } from '../utils/report.mapper.js';

export async function createReportService(
  mapId: string,
  body: {
    name: string;
    description: string;
    owner: string;
    recurrence: string;
    template: string;
    content?: object;
    configuration?: object;
  }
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

    const existingReport = await Report.findOne({
      where: {
        name: body.name,
        map_id: mapId,
      },
    });

    if (existingReport) {
      throw new Error(
        `A report with the name '${body.name}' already exists in this map`
      );
    }

    const report = await Report.create(
      {
        name: body.name,
        description: body.description,
        map_id: mapId,
        owner_id: body.owner,
        recurrence: body.recurrence,
        template: body.template,
        content: body.content ?? {},
        configuration: body.configuration ?? {},
      },
      { transaction }
    );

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

export async function getReportsService(
  mapId: string,
  query: ReportListQuery = {}
): Promise<{ reports: ReportListResponse[]; total: number }> {
  if (!mapId) {
    throw new Error('Map ID is required');
  }

  const map = await Map.findByPk(mapId);
  if (!map) {
    throw new Error(`Map with ID '${mapId}' not found`);
  }

  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const offset = (page - 1) * limit;

  const { rows: reports, count: total } = await Report.findAndCountAll({
    where: {
      map_id: mapId,
    },
    limit,
    offset,
    order: [[query.sortBy ?? 'createdAt', query.sortOrder ?? 'DESC']],
  });

  const reportsResponse: ReportListResponse[] = reports.map((report) =>
    toReportResponse(report)
  );

  return {
    reports: reportsResponse,
    total,
  };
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

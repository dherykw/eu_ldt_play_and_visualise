// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Report } from '@models/report.model.js';
import { getMapByIdService } from '@services/map.service.js';
import {
  createReportService,
  deleteReportService,
  generateReportWithInstanceService,
  getReportByNameService,
  getReportDataById,
  getReportsService,
  getReportWithMapAndPlotsByIdService,
  listReportsService,
  updateReportService,
  validateReportAccess,
} from '@services/report.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { validate as isValidUUID } from 'uuid';
import { authProvider } from '../providers/provider-resolver.js';
import { FilterRoute } from '../types/filter.type.js';
import { ReportBody, ReportResponseData } from '../types/report.types.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { toReportResponse } from '../utils/report.mapper.js';
import { getFileReportName } from '../utils/report.utils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const FILE = 'report.controller.ts';

function sendError(
  req: FastifyRequest,
  res: FastifyReply,
  statusCode: number,
  operation: string,
  details: string
): void {
  req.raw.context!.errorMessage = details;
  res.status(statusCode).send({
    error: `Error ${operation} report`,
    details,
  });
}

function validateMapId(mapId: string): string | null {
  if (!isValidUUID(mapId)) return 'Map ID is required';
  return null;
}

function validateReportId(reportId: string): string | null {
  if (!isValidUUID(reportId)) return 'Report ID is required';
  return null;
}

function handleNotFoundError(
  req: FastifyRequest,
  res: FastifyReply,
  error: unknown,
  operation: string
): boolean {
  const errorMessage = String(error);

  if (errorMessage.includes('Map not found')) {
    sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, operation, 'Map not found');
    return true;
  }

  if (errorMessage.includes('Report not found')) {
    sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, operation, 'Report not found');
    return true;
  }

  return false;
}

function validateMapAndReportIds(
  req: FastifyRequest,
  mapId: string,
  reportId: string,
  res: FastifyReply,
  operation: string
): boolean {
  const mapIdError = validateMapId(mapId);
  if (mapIdError) {
    sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, operation, mapIdError);
    return false;
  }

  const reportIdError = validateReportId(reportId);
  if (reportIdError) {
    sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, operation, reportIdError);
    return false;
  }

  return true;
}

async function validateReportAccessWithAuth(
  req: FastifyRequest<{ Params: { mapId: string; reportId: string } }>,
  res: FastifyReply,
  operation: string
): Promise<{ success: boolean; userInfo?: any; report?: any; map?: any }> {
  try {
    const { mapId, reportId } = req.params;

    if (!validateMapAndReportIds(req, mapId, reportId, res, operation)) {
      return { success: false };
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const { report, map } = await getReportDataById(mapId, reportId);

    if (!validateReportAccess(report, userInfo.sub, roles)) {
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN, operation, 'Forbidden access to report');
      return { success: false };
    }

    return { success: true, userInfo, report, map };
  } catch (error: unknown) {
    handleNotFoundError(req, res, error, operation);
    return { success: false };
  }
}

export const createReport = async (
  req: FastifyRequest<{
    Params: { mapId: string };
    Body: ReportBody;
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'createReport';
  try {
    const { mapId } = req.params;

    const mapIdError = validateMapId(mapId);
    if (mapIdError) {
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, 'creating', mapIdError);
      return;
    }

    if (
      !req.body.layers ||
      !Array.isArray(req.body.layers) ||
      req.body.layers.length === 0
    ) {
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, 'creating', 'At least one layer is required');
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );
    const createdReport = await createReportService(
      mapId,
      req.body,
      userInfo.sub
    );
    const response: ReportResponseData = toReportResponse(createdReport);

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(response));
  } catch (error: unknown) {
    serializeErrorForLogging(req, error);
    const errorMessage = String(error);

    if (errorMessage.includes('permissions')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error creating report',
        details: 'Insufficient permissions to access this map',
      });
    }

    if (errorMessage.toLocaleLowerCase().includes('map not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating report',
        details: 'Map not found',
      });
    }

    if (errorMessage.toLocaleLowerCase().includes('report name already exists')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error creating report',
        details: 'Report name already exists',
      });
    }

    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating report',
    });
  }
};

export const getReportByName = async (
  req: FastifyRequest<{ Params: { mapId: string; name: string } }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getReportByName';
  try {
    const { mapId, name } = req.params;

    if (!mapId) {
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, 'fetching', 'Map ID is required');
      return;
    }

    if (!name) {
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, 'fetching', 'Name is required');
      return;
    }

    const report = await getReportByNameService(name, mapId);

    if (!report) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([]);
      return;
    }

    const reportResponse = toReportResponse(report);
    const sanitizedResponse = sanitizeResponse(reportResponse);

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send([{ id: sanitizedResponse.id, name: sanitizedResponse.name }]);
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('Name and Map ID are required')) {
      req.raw.context!.errorMessage = errorMessage;
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report by name',
        details: 'Name and Map ID are required',
      });
      return;
    }

    serializeErrorForLogging(req, error);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error retrieving report by name',
    });
  }
};

export const listReports = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listReports';
  try {
    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      req.raw.context!.errorMessage = 'UserId is required';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error fetching reports',
        details: 'UserId is required',
      });
    }

    let filters;
    try {
      filters = getFilters(req.query.filters, Report);
    } catch {
      req.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching reports',
        details: FILTERS_ERROR_MESSAGE,
      });
    }

    const page = req.query.page
      ? Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      : undefined;
    const pageSize = req.query.pageSize
      ? Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10))
      : undefined;

    const select = req.query.select === 'true';

    const result = await listReportsService(
      filters,
      userInfo.sub,
      roles,
      page,
      pageSize,
      select
    );

    const reports = Array.isArray(result) ? result : result.reports;
    const responseData = Array.isArray(result)
      ? reports
      : {
          data: reports,
          pagination: {
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: Math.ceil(result.total / result.pageSize),
          },
        };

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responseData));
  } catch (error: unknown) {
    serializeErrorForLogging(req, error);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching reports',
    });
  }
};

export const getReports = async (
  req: FastifyRequest<{
    Params: { mapId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getReports';
  try {
    const { mapId } = req.params;

    const map = await getMapByIdService(mapId);
    if (!map) {
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, 'fetching', 'Map not found');
      return;
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      req.raw.context!.errorMessage = 'UserId is required';
      res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error fetching reports',
        details: 'UserId is required',
      });
      return;
    }

    const reports = await getReportsService(mapId, userInfo.sub, roles);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(reports));
  } catch (error: unknown) {
    serializeErrorForLogging(req, error);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching reports',
    });
  }
};

export const getReportById = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getReportById';
  try {
    const { mapId, reportId } = req.params;

    if (!validateMapAndReportIds(req, mapId, reportId, res, 'fetching')) {
      return;
    }

    const reportResponse = await getReportWithMapAndPlotsByIdService(
      mapId,
      reportId
    );

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!validateReportAccess(reportResponse, userInfo.sub, roles)) {
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN, 'fetching', 'Forbidden access to report');
      return;
    }

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(reportResponse));
  } catch (error: unknown) {
    serializeErrorForLogging(req, error);

    if (handleNotFoundError(req, res, error, 'fetching')) {
      return;
    }

    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching report by Id',
    });
  }
};

export const updateReport = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string };
    Body: ReportBody;
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'updateReport';
  const transaction = await Report.sequelize!.transaction();

  try {
    const validation = await validateReportAccessWithAuth(req, res, 'updating');
    if (!validation.success) {
      await transaction.rollback();
      return;
    }

    if (
      !req.body.layers ||
      !Array.isArray(req.body.layers) ||
      req.body.layers.length === 0
    ) {
      await transaction.rollback();
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, 'updating', 'At least one layer is required');
      return;
    }

    const { userInfo } = validation;
    const { mapId, reportId } = req.params;

    const updatedReport = await updateReportService(
      mapId,
      reportId,
      req.body,
      userInfo.sub,
      transaction
    );

    await transaction.commit();

    const response = toReportResponse(updatedReport);

    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(response));
  } catch (error: unknown) {
    await transaction.rollback();
    serializeErrorForLogging(req, error);

    if (handleNotFoundError(req, res, error, 'updating')) {
      return;
    }

    if (error instanceof Error && error.message.toLocaleLowerCase().includes('report name already exists')) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error updating report',
        details: 'Report name already exists',
      });
      return;
    }

    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating report',
    });
  }
};

export const getReportFile = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getReportFile';
  try {
    const { mapId, reportId } = req.params;

    if (!mapId || !reportId) {
      req.raw.context!.errorMessage = 'Map ID and Report ID are required';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: 'Map ID and Report ID are required',
      });
    }

    const pdfBuffer = await generateReportWithInstanceService(
      mapId,
      reportId,
      req.log
    );

    res.header('Content-Type', 'application/pdf');
    res.header(
      'Content-Disposition',
      `attachment; filename="${getFileReportName(Date.now())}"`
    );
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(pdfBuffer);
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('is required')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: 'Required parameters are missing',
      });
    }

    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: 'Report or map not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error generating report file',
    });
  }
};

export const deleteReport = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'deleteReport';
  const transaction = await Report.sequelize!.transaction();

  try {
    const validation = await validateReportAccessWithAuth(req, res, 'deleting');
    if (!validation.success) return;

    const { userInfo } = validation;
    const { mapId, reportId } = req.params;

    const result = await deleteReportService(
      mapId,
      reportId,
      userInfo.sub,
      transaction
    );

    if (!result) {
      await transaction.rollback();
      sendError(req, res, HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST, 'deleting', 'Report not found');
      return;
    }

    await transaction.commit();

    res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error: unknown) {
    await transaction.rollback();
    serializeErrorForLogging(req, error);

    if (handleNotFoundError(req, res, error, 'deleting')) {
      return;
    }

    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting report',
    });
  }
};

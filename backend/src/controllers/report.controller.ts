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
import { handleControllerError } from '../utils/errorUtils.js';
import { toReportResponse } from '../utils/report.mapper.js';
import { getFileReportName } from '../utils/report.utils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import { getReadWriteAccess, getUserInfoSummary } from '../utils/access.utils.js';
import { MapScope } from '../types/map.types.js';

const FILE = 'report.controller.ts';
const FORBIDDEN_MESSAGE = 'Forbidden access to report';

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

function validateMapAndReportIds(
  req: FastifyRequest,
  mapId: string,
  reportId: string,
  res: FastifyReply,
  operation: string
): boolean {
  const mapIdError = validateMapId(mapId);
  if (mapIdError) {
    sendError(
      req,
      res,
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
      operation,
      mapIdError
    );
    return false;
  }

  const reportIdError = validateReportId(reportId);
  if (reportIdError) {
    sendError(
      req,
      res,
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
      operation,
      reportIdError
    );
    return false;
  }

  return true;
}

async function getAndCheckReportById(
  data: {
    owner: string;
    scope: MapScope;
    restricted_read?: string[];
    restricted_write?: string[];
  },
  accessToken: string | undefined
) {
  const { userId, userRoles, permissions } =
    await getUserInfoSummary(accessToken);

  const { hasReadAccess, hasWriteAccess } = getReadWriteAccess(
    data,
    userId,
    userRoles,
    permissions
  );

  return { userId, userRoles, permissions, hasAccess: hasReadAccess, hasWriteAccess };
}

async function validateReportAccess(
  req: FastifyRequest<{ Params: { mapId: string; reportId: string } }>,
  res: FastifyReply,
  operation: string,
  data: {
    owner: string;
    scope: MapScope;
    restricted_read?: string[];
    restricted_write?: string[];
  }
): Promise<{
  success: boolean;
  userId: string | null;
  userRoles: string[];
  permissions: string[];
  hasWriteAccess?: boolean;
}> {
  const { hasAccess, hasWriteAccess, userId, userRoles, permissions } =
    await getAndCheckReportById(data, req.cookies.access_token);

  if (!hasAccess) {
    sendError(
      req,
      res,
      HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN,
      operation,
      FORBIDDEN_MESSAGE
    );
    return { success: false, userId: null, userRoles: [], permissions: [] };
  }

  return { success: true, userId, userRoles, permissions, hasWriteAccess };
}

async function validateReportForWriteOperation(
  req: FastifyRequest<{ Params: { mapId: string; reportId: string } }>,
  res: FastifyReply,
  operation: string,
  transaction: any
): Promise<{ success: boolean; userId: string | null; report: any }> {
  const { mapId, reportId } = req.params;

  if (!validateMapAndReportIds(req, mapId, reportId, res, operation)) {
    await transaction.rollback();
    return { success: false, userId: null, report: null };
  }

  const report = await getReportDataById(mapId, reportId);

  const hasAccess = await validateReportAccess(req, res, operation, {
    owner: report.owner,
    scope: report.scope,
    restricted_read: report.restricted_read,
    restricted_write: report.restricted_write,
  });

  if (!hasAccess.hasWriteAccess) {
    await transaction.rollback();
    sendError(
      req,
      res,
      HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN,
      operation,
      FORBIDDEN_MESSAGE
    );
    return { success: false, userId: null, report: null };
  }

  return { success: true, userId: hasAccess.userId, report };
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
      sendError(
        req,
        res,
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
        'creating',
        mapIdError
      );
      return;
    }

    const map = await getMapByIdService(mapId);
    if (!map) throw new Error('Map not found');

    if (
      !req.body.layers ||
      !Array.isArray(req.body.layers) ||
      req.body.layers.length === 0
    ) {
      sendError(
        req,
        res,
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
        'creating',
        'At least one layer is required'
      );
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const { hasReadAccess } = getReadWriteAccess(
      map,
      userInfo.sub,
      userInfo.roles ?? [],
      userInfo.permissions ?? []
    );

    if (!hasReadAccess) {
      throw new Error('Forbidden access to map');
    }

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
    handleControllerError(req, res, error, 'creating report', 'report');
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
      sendError(
        req,
        res,
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
        'fetching',
        'Map ID is required'
      );
      return;
    }

    if (!name) {
      sendError(
        req,
        res,
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
        'fetching',
        'Name is required'
      );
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
    handleControllerError(req, res, error, 'fetching report by name', 'report');
  }
};

export const listReports = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listReports';

  try {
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

    const { userId, userRoles, permissions } = await getUserInfoSummary(
      req.cookies.access_token
    );

    const page = req.query.page
      ? Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      : undefined;
    const pageSize = req.query.pageSize
      ? Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10))
      : undefined;

    const select = req.query.select === 'true';

    const result = await listReportsService(
      filters,
      userId,
      userRoles,
      permissions,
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
    handleControllerError(req, res, error, 'fetching reports', 'report');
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
      sendError(
        req,
        res,
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
        'fetching',
        'Map not found'
      );
      return;
    }

    const { userId, userRoles } = await getUserInfoSummary(
      req.cookies.access_token
    );

    if (!userId) {
      req.raw.context!.errorMessage = 'UserId is required';
      res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error fetching reports',
        details: 'UserId is required',
      });
      return;
    }

    const reports = await getReportsService(mapId, userId, userRoles);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(reports));
  } catch (error: unknown) {
    handleControllerError(req, res, error, 'fetching reports', 'report');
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

    const hasAccess = await validateReportAccess(req, res, 'fetching', {
      owner: reportResponse.owner,
      scope: reportResponse.scope,
      restricted_read: reportResponse.restricted_read,
      restricted_write: reportResponse.restricted_write,
    });

    if (!hasAccess.success) return;

    const reportResponseWithActions = {
      ...reportResponse,
      actions: {
        readOnly: !hasAccess.hasWriteAccess,
      },
    };

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(reportResponseWithActions));
  } catch (error: unknown) {
    handleControllerError(req, res, error, 'fetching report by Id', 'report');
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
    if (
      !req.body.layers ||
      !Array.isArray(req.body.layers) ||
      req.body.layers.length === 0
    ) {
      await transaction.rollback();
      sendError(
        req,
        res,
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
        'updating',
        'At least one layer is required'
      );
      return;
    }

    const { mapId, reportId } = req.params;

    const validation = await validateReportForWriteOperation(
      req,
      res,
      'updating',
      transaction
    );
    if (!validation.success || !validation.userId) {
      return;
    }

    const updatedReport = await updateReportService(
      mapId,
      reportId,
      req.body,
      validation.userId,
      transaction
    );

    await transaction.commit();

    const response = toReportResponse(updatedReport);

    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(response));
  } catch (error: unknown) {
    await transaction.rollback();
    handleControllerError(req, res, error, 'updating report', 'report');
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

    const report = await getReportDataById(mapId, reportId);

    const hasAccess = await validateReportAccess(
      req,
      res,
      'generating report file',
      {
        owner: report.owner,
        scope: report.scope,
        restricted_read: report.restricted_read,
        restricted_write: report.restricted_write,
      }
    );

    if (!hasAccess.success) {
      return;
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
    handleControllerError(req, res, error, 'generating report file', 'report');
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
    const { mapId, reportId } = req.params;

    const validation = await validateReportForWriteOperation(
      req,
      res,
      'deleting',
      transaction
    );
    if (!validation.success || !validation.userId) {
      return;
    }

    const result = await deleteReportService(
      mapId,
      reportId,
      validation.userId,
      transaction
    );

    if (!result) {
      await transaction.rollback();
      sendError(
        req,
        res,
        HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST,
        'deleting',
        'Report not found'
      );
      return;
    }

    await transaction.commit();

    res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error: unknown) {
    await transaction.rollback();
    handleControllerError(req, res, error, 'deleting report', 'report');
  }
};

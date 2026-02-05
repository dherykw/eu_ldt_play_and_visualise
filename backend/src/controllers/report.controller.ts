// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Report } from '@models/report.model.js';
import {
  createReportService,
  deleteReportService,
  generateReportWithInstanceService,
  getAllReportsData,
  getReportByNameService,
  getReportDataById,
  getReportsService,
  listReportsService,
  updateReportService,
  validateMapAccess,
  validateReportAccess,
} from '@services/report.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { authProvider } from '../providers/provider-resolver.js';
import { FilterRoute } from '../types/filter.type.js';
import { ReportBody, ReportResponseData } from '../types/report.types.js';
import { toReportResponse } from '../utils/report.mapper.js';
import { getFileReportName } from '../utils/report.utils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

function validateMapId(mapId: string): string | null {
  if (!mapId) return 'Map ID is required';
  return null;
}

function validateReportId(reportId: string): string | null {
  if (!reportId) return 'Report ID is required';
  return null;
}

function validateRequestBody(body: any): string | null {
  if (!body || Object.keys(body).length === 0)
    return 'Request body is required';
  return null;
}

function validateMapAndReportIds(
  mapId: string,
  reportId: string,
  res: FastifyReply,
  operation: string
): boolean {
  const mapIdError = validateMapId(mapId);
  if (mapIdError) {
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: `Error ${operation} report`,
      details: mapIdError,
    });
    return false;
  }

  const reportIdError = validateReportId(reportId);
  if (reportIdError) {
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: `Error ${operation} report`,
      details: reportIdError,
    });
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

    if (!validateMapAndReportIds(mapId, reportId, res, operation)) {
      return { success: false };
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const { report, map } = await getReportDataById(mapId, reportId);

    if (!validateMapAccess(map, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: `Error ${operation} report`,
        details: 'Forbidden access to map report',
      });
      return { success: false };
    }

    if (!validateReportAccess(report, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: `Error ${operation} report`,
        details: 'Forbidden access to report',
      });
      return { success: false };
    }

    return { success: true, userInfo, report, map };
  } catch {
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
  try {
    const { mapId } = req.params;

    const mapIdError = validateMapId(mapId);
    if (mapIdError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating report',
        details: mapIdError,
      });
      return;
    }

    const bodyError = validateRequestBody(req.body);
    if (bodyError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating report',
        details: bodyError,
      });
      return;
    }

    if (
      !req.body.layers ||
      !Array.isArray(req.body.layers) ||
      req.body.layers.length === 0
    ) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating report',
        details: 'At least one layer is required',
      });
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
  } catch {
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating report',
    });
  }
};

export const getReportByName = async (
  req: FastifyRequest<{ Params: { mapId: string; name: string } }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId, name } = req.params;

    if (!mapId) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: 'Map ID is required',
      });
      return;
    }

    if (!name) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: 'Name is required',
      });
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
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Name and Map ID are required')) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report by name',
        details: errorMessage,
      });
      return;
    }

    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error retrieving report by name',
    });
  }
};

export const listReports = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error fetching reports',
        details: 'UserId is required',
      });
    }

    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error fetching reports',
          details: 'Invalid filters format',
        });
        return;
      }
    }

    const responses = await listReportsService(filters, userInfo.sub, roles);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(responses));
  } catch {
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
  try {
    const { mapId } = req.params;

    const mapIdError = validateMapId(mapId);
    if (mapIdError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching reports',
        details: mapIdError,
      });
      return;
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error fetching reports',
        details: 'UserId is required',
      });
      return;
    }

    const { map } = await getAllReportsData(mapId);

    if (!validateMapAccess(map, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching reports',
        details: 'Forbidden access to map reports',
      });
      return;
    }

    const reports = await getReportsService(mapId, userInfo.sub, roles);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(reports));
  } catch {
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
  try {
    const validation = await validateReportAccessWithAuth(req, res, 'fetching');
    if (!validation.success) return;

    const { report } = validation;
    const reportResponse = toReportResponse(report);
    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(reportResponse));
  } catch {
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
  const transaction = await Report.sequelize!.transaction();

  try {
    const validation = await validateReportAccessWithAuth(req, res, 'updating');
    if (!validation.success) {
      await transaction.rollback();
      return;
    }

    const bodyError = validateRequestBody(req.body);
    if (bodyError) {
      await transaction.rollback();
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating report',
        details: bodyError,
      });
      return;
    }

    if (
      !req.body.layers ||
      !Array.isArray(req.body.layers) ||
      req.body.layers.length === 0
    ) {
      await transaction.rollback();
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating report',
        details: 'At least one layer is required',
      });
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
  } catch {
    await transaction.rollback();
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
  try {
    const { mapId, reportId } = req.params;

    if (!mapId || !reportId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: 'Map ID and Report ID are required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const pdfBuffer = await generateReportWithInstanceService(
      mapId,
      reportId,
      userInfo.sub,
      req.log
    );

    res.header('Content-Type', 'application/pdf');
    res.header(
      'Content-Disposition',
      `attachment; filename="${getFileReportName(Date.now())}"`
    );
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(pdfBuffer);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    if (
      errorMessage.includes('is required') ||
      errorMessage.includes('not found')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: errorMessage,
      });
    }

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
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting report',
        details: 'Report not found',
      });
      return;
    }

    await transaction.commit();

    res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch {
    await transaction.rollback();
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting report',
    });
  }
};

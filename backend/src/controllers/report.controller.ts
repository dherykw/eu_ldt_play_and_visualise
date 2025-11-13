// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */

import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import {
  createReportService,
  getReportsService,
  getReportByNameService,
  listReportsService,
  updateReportService,
  deleteReportService,
  getReportDataById,
  getAllReportsData,
  validateReportAccess,
  validateMapAccess,
} from '@services/report.service.js';
import { generateReportFileService } from '@services/report-file.service.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import { ReportResponseData, ReportBody } from '../types/report.types.js';
import { toReportResponse } from '../utils/report.mapper.js';
import { FilterRoute } from '../types/filter.type.js';
import { authProvider } from '../providers/provider-resolver.js';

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

function handleServiceError(
  error: unknown,
  res: FastifyReply,
  operation: string
): void {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error';

  if (errorMessage.includes('Failed to fetch user info')) {
    res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
      error: `Error ${operation} report`,
      details: 'Authentication failed - please login again',
    });
    return;
  }

  res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
    error: `Error ${operation} report`,
    details: errorMessage,
  });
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
  } catch (error) {
    handleServiceError(error, res, 'creating');
  }
};

export const getReportByName = async (
  req: FastifyRequest<{ Params: { mapId: string; name: string } }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId, name } = req.params;

    if (!mapId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: 'Map ID is required',
      });
    }

    if (!name) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: 'Name is required',
      });
    }

    const report = await getReportByNameService(name, mapId);

    if (!report) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([]);
    }

    const reportResponse = toReportResponse(report);
    const sanitizedResponse = sanitizeResponse(reportResponse);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([sanitizedResponse]);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Name and Map ID are required')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report by name',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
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

    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error fetching reports',
          details: 'Invalid filters format',
        });
      }
    }

    const responses = await listReportsService(filters, userInfo.sub, roles);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch (error) {
    return handleServiceError(error, res, 'fetching');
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
  } catch (error) {
    handleServiceError(error, res, 'fetching');
  }
};

export const getReportById = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId, reportId } = req.params;

    if (!validateMapAndReportIds(mapId, reportId, res, 'fetching')) {
      return;
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const { report, map } = await getReportDataById(mapId, reportId);

    if (!validateMapAccess(map, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching report',
        details: 'Forbidden access to map report',
      });
      return;
    }

    if (!validateReportAccess(report, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error fetching report',
        details: 'Forbidden access to report',
      });
      return;
    }

    const reportResponse = toReportResponse(report);
    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(reportResponse));
  } catch (error) {
    handleServiceError(error, res, 'fetching');
  }
};

export const updateReport = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string };
    Body: ReportBody;
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId, reportId } = req.params;

    if (!validateMapAndReportIds(mapId, reportId, res, 'updating')) {
      return;
    }

    const bodyError = validateRequestBody(req.body);
    if (bodyError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating report',
        details: bodyError,
      });
      return;
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const { report, map } = await getReportDataById(mapId, reportId);

    if (!validateMapAccess(map, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error updating report',
        details: 'Forbidden access to map report',
      });
      return;
    }

    if (!validateReportAccess(report, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error updating report',
        details: 'Forbidden access to report',
      });
      return;
    }

    const updatedReport = await updateReportService(
      mapId,
      reportId,
      req.body,
      userInfo.sub
    );
    const response = toReportResponse(updatedReport);

    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(response));
  } catch (error) {
    handleServiceError(error, res, 'updating');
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

    if (!mapId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: 'Map ID is required',
      });
    }

    if (!reportId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: 'Report ID is required',
      });
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const { report, map } = await getReportDataById(mapId, reportId);

    if (!validateMapAccess(map, userInfo.sub, roles)) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error generating report file',
        details: 'Forbidden access to map report',
      });
    }

    if (!validateReportAccess(report, userInfo.sub, roles)) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error generating report file',
        details: 'Forbidden access to report',
      });
    }

    const pdfBuffer = await generateReportFileService(
      mapId,
      reportId,
      userInfo.sub
    );

    res.header('Content-Type', 'application/pdf');
    res.header('Content-Disposition', 'attachment; filename="report.pdf"');
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(pdfBuffer);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error generating report file',
      details: errorMessage,
    });
  }
};

export const deleteReport = async (
  req: FastifyRequest<{
    Params: { mapId: string; reportId: string };
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId, reportId } = req.params;

    if (!validateMapAndReportIds(mapId, reportId, res, 'deleting')) {
      return;
    }

    const { userInfo, roles } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const { report, map } = await getReportDataById(mapId, reportId);

    if (!validateMapAccess(map, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error deleting report',
        details: 'Forbidden access to map report',
      });
      return;
    }

    if (!validateReportAccess(report, userInfo.sub, roles)) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error deleting report',
        details: 'Forbidden access to report',
      });
      return;
    }

    const result = await deleteReportService(mapId, reportId, userInfo.sub);

    if (!result) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting report',
        details: 'Report not found',
      });
      return;
    }

    res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    handleServiceError(error, res, 'deleting');
  }
};

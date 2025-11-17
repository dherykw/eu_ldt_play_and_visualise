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
  getReportByIdService,
  getReportByNameService,
  listReportsService,
  updateReportService,
} from '@services/report.service.js';
import { generateReportFileService } from '@services/report-file.service.js';
import { getMapByIdService } from '@services/map.service.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import {
  CreateReportSuccessResponse,
  ReportBody,
} from '../types/report.types.js';
import { toReportResponse } from '../utils/report.mapper.js';
import { FilterRoute } from '../types/filter.type.js';
import { authProvider } from '../providers/provider-resolver.js';
import { getFileReportName } from '../utils/report.utils.js';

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

  const badRequestErrors = [
    'Map ID is required',
    'Report ID is required',
    'Body is required',
    'Owner ID is required',
    'Missing required fields',
    'not found',
    'already exists',
    'Invalid layer keys',
    'Invalid plot IDs',
  ];

  if (badRequestErrors.some((err) => errorMessage.includes(err))) {
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: `Error ${operation} report`,
      details: errorMessage,
    });
    return;
  }

  res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
    error: `Error ${operation} report`,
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
    const response: CreateReportSuccessResponse = toReportResponse(
      createdReport
    ) as CreateReportSuccessResponse;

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

    const responses = await listReportsService(filters);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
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

    const reports = await getReportsService(mapId);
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

    const mapIdError = validateMapId(mapId);
    if (mapIdError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: mapIdError,
      });
      return;
    }

    const reportIdError = validateReportId(reportId);
    if (reportIdError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: reportIdError,
      });
      return;
    }

    const report = await getReportByIdService(mapId, reportId);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizeResponse(report));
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

    const mapIdError = validateMapId(mapId);
    if (mapIdError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating report',
        details: mapIdError,
      });
      return;
    }

    const reportIdError = validateReportId(reportId);
    if (reportIdError) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating report',
        details: reportIdError,
      });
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

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );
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

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const mapData = await getMapByIdService(mapId);

    if (!mapData || mapData.owner !== userInfo.sub) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching map',
        details: 'Forbidden access to private map',
      });
    }

    const pdfBuffer = await generateReportFileService(
      mapData,
      reportId,
      new Date()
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
      errorMessage.includes('Map ID is required') ||
      errorMessage.includes('Report ID is required') ||
      errorMessage.includes('not found')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error generating report file',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error generating report file',
      details: 'An unexpected error occurred',
    });
  }
};

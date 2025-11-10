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
} from '@services/report.service.js';
import { generateReportFileService } from '@services/report-file.service.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import {
  CreateReportSuccessResponse,
  ReportBody,
} from '../types/report.types.js';
import { toReportResponse } from '../utils/report.mapper.js';
import { FilterRoute } from '../types/filter.type.js';
import { authProvider } from '../providers/provider-resolver.js';

export const createReport = async (
  req: FastifyRequest<{
    Params: { mapId: string };
    Body: ReportBody;
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId } = req.params;

    if (mapId == null || mapId === '') {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating report',
        details: 'Map ID is required',
      });
    }

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating report',
        details: 'Request body is required',
      });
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

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(response));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Failed to fetch user info')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error creating report',
        details: 'Authentication failed - please login again',
      });
    }

    if (
      errorMessage.includes('Map ID is required') ||
      errorMessage.includes('Body and MapId are required') ||
      errorMessage.includes('Owner ID is required') ||
      errorMessage.includes('Missing required fields') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('already exists') ||
      errorMessage.includes('Invalid layer keys') ||
      errorMessage.includes('Invalid plot IDs')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating report',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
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

    if (!mapId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching reports',
        details: 'Map ID is required',
      });
    }

    const reports = await getReportsService(mapId);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(reports));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('MapId is required')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching reports',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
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
    const { mapId, reportId } = req.params;

    if (!mapId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: 'Map ID is required',
      });
    }

    if (!reportId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: 'Report ID is required',
      });
    }

    const report = await getReportByIdService(mapId, reportId);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(report));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('MapId is required') ||
      errorMessage.includes('ReportId is required') ||
      errorMessage.includes('not found')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching report',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching report',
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

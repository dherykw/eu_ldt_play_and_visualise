import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import {
  createReportService,
  getReportsService,
  getReportByIdService,
} from '@services/report.service.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import {
  CreateReportSuccessResponse,
  ReportListQuery,
} from '../types/report.types.js';
import { toReportResponse } from '../utils/report.mapper.js';

export const createReport = async (
  req: FastifyRequest<{
    Params: { mapId: string };
    Body: {
      name: string;
      description: string;
      owner: string;
      recurrence: string;
      template: string;
      content?: object;
      configuration?: object;
    };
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

    const {
      name,
      description,
      owner,
      recurrence,
      template,
      content,
      configuration,
    } = req.body;

    const createdReport = await createReportService(mapId, {
      name,
      description,
      owner,
      recurrence,
      template,
      content,
      configuration,
    });

    const response: CreateReportSuccessResponse =
      toReportResponse(createdReport);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(response));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('Map ID is required') ||
      errorMessage.includes('Request body is required') ||
      errorMessage.includes('Missing required fields') ||
      errorMessage.includes('not found')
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

export const getReports = async (
  req: FastifyRequest<{
    Params: { mapId: string };
    Querystring: ReportListQuery;
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId } = req.params;
    const { query } = req;

    if (!mapId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching reports',
        details: 'Map ID is required',
      });
    }

    const { reports, total } = await getReportsService(mapId, query);

    res.header('X-Total-Count', total.toString());
    res.header('X-Page', query.page?.toString() ?? '1');
    res.header('X-Limit', query.limit?.toString() ?? '10');

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(reports));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Map ID is required')) {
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
      errorMessage.includes('Map ID is required') ||
      errorMessage.includes('Report ID is required') ||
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

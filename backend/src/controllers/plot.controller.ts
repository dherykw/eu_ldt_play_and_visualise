// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { Plot } from '@models/plot.model.js';
import {
  checkPlotDependenciesService,
  createPlotService,
  deletePlotService,
  findPlotByNameService,
  listPlotByIdService,
  listPlotsService,
  updatePlotService,
} from '@services/plot.service.js';
import {
  exportPlotAsDataFileService,
  exportPlotAsImageService,
} from '@services/plotExport.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { validate as isValidUUID } from 'uuid';
import { authProvider } from '../providers/provider-resolver.js';
import {
  ExportFormat,
  ExportImageFormat,
  PlotBody,
  PlotListRoute,
  PlotParams,
  PlotRoute,
} from '../types/plots.type.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import {
  sanitizeResponse,
  sanitizeXmlResponse,
} from '../utils/sanitizeResponse.js';

const FILE = 'plot.controller.ts';

export const createPlot = async (
  req: FastifyRequest<{ Body: PlotBody; Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'createPlot';
  try {
    const { dataLayerId } = req.params;
    if (!isValidUUID(dataLayerId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataLayerId" is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating plot',
        details: 'DataLayerId is required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const createdPlot = await createPlotService(
      req.body,
      dataLayerId,
      userInfo.sub
    );

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(createdPlot));
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('Data layer not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating plot',
        details: 'Data layer not found',
      });
    }

    if(errorMessage.includes('Plot name already exists')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error creating plot',
        details: 'Plot name already exists',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating plot',
    });
  }
};

export const listPlots = async (
  req: FastifyRequest<PlotListRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listPlots';
  try {
    const { dataLayerId } = req.params;
    if (!isValidUUID(dataLayerId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataLayerId" is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plots',
        details: 'DataLayerId is required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      req.raw.context!.errorMessage =
        'Authorization failed: userId (sub) is missing from user info';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error listing plots',
        details: 'UserId is required',
      });
    }

    let filters;
    try {
      filters = getFilters(req.query.filters, Plot);
    } catch {
      req.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plots',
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

    const result = await listPlotsService(
      dataLayerId,
      filters,
      page,
      pageSize,
      select
    );

    const plots = Array.isArray(result) ? result : result.plots;
    const responseData = Array.isArray(result)
      ? plots
      : {
          data: plots,
          pagination: {
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: Math.ceil(result.total / result.pageSize),
          },
        };

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responseData));
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('Data layer not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plots',
        details: 'Data layer not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error listing plots',
    });
  }
};

export const listPlotById = async (
  req: FastifyRequest<{ Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listPlotById';
  try {
    const { dataLayerId, plotId } = req.params;
    if (!isValidUUID(dataLayerId) || !isValidUUID(plotId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameters "dataLayerId" and "plotId" are missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plot by Id',
        details: 'dataLayerId and plotId are required',
      });
    }

    const plot = await listPlotByIdService(dataLayerId, plotId);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(plot));
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plot',
        details: 'Plot or DataLayer not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching plot by Id',
    });
  }
};

export const findDataLayerByName = async (
  req: FastifyRequest<{ Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'findDataLayerByName';
  const ERROR_MSG = 'Error fetching plot by name';
  try {
    const { dataLayerId, plotName } = req.params;
    if (!dataLayerId || !plotName) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameters "dataLayerId" and "plotName" are missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_MSG,
        details: 'dataLayerId and plotName are required',
      });
    }

    const plot = await findPlotByNameService(dataLayerId, plotName);

    if (!plot) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([]);
    }

    const sanitizedPlot = sanitizeResponse(plot);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send([{ id: sanitizedPlot.id, name: sanitizedPlot.name }]);
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('Data layer not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_MSG,
        details: 'Data layer not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: ERROR_MSG,
    });
  }
};

export const updatePlot = async (
  req: FastifyRequest<PlotRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'updatePlot';
  try {
    const { dataLayerId, plotId } = req.params;
    if (!isValidUUID(dataLayerId) || !isValidUUID(plotId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameters "dataLayerId" and "plotId" are missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating plot',
        details: 'dataLayerId and plotId are required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const updatedPlot = await updatePlotService(
      req.body,
      dataLayerId,
      userInfo.sub,
      plotId
    );

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(updatedPlot));
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating plot',
        details: 'Plot or DataLayer not found',
      });
    }

    if(errorMessage.includes('Plot name already exists')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error updating plot',
        details: 'Plot name already exists',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating plot',
    });
  }
};

export const deletePlot = async (
  req: FastifyRequest<{ Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'deletePlot';
  const transaction = await DataLayer.sequelize!.transaction();

  try {
    const { dataLayerId, plotId } = req.params;
    if (!isValidUUID(dataLayerId) || !isValidUUID(plotId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameters "dataLayerId" and "plotId" are missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting plot',
        details: 'dataLayerId and plotId are required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    await deletePlotService(dataLayerId, plotId, userInfo.sub, transaction);

    await transaction.commit();

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await transaction.rollback();
    const errorMessage = String(error);

    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting plot',
        details: 'Plot or DataLayer not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting plot',
    });
  }
};

function validateFileFormat(format: string): format is ExportFormat {
  return Object.values(ExportFormat).includes(format as ExportFormat);
}

export const exportPlotAsDataFile = async (
  req: FastifyRequest<{ Params: PlotParams; Querystring: { format?: string } }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'exportPlotAsDataFile';
  try {
    const { dataLayerId, plotId } = req.params;
    const { format } = req.query;

    if (!isValidUUID(dataLayerId) || !isValidUUID(plotId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameters "dataLayerId" and "plotId" are missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error exporting plot data',
        details: 'dataLayerId and plotId are required',
      });
    }

    const normalizedFormat = format!.toLowerCase();

    if (!validateFileFormat(normalizedFormat)) {
      const safeFormat = format!
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');

      req.raw.context!.errorMessage = `Request validation failed: invalid export format provided. Expected one of: ${Object.values(ExportFormat).join(', ')}, got: ${safeFormat}`;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Invalid format',
        details: `Format must be one of: ${Object.values(ExportFormat).join(', ')}. Got: ${safeFormat}`,
      });
    }

    const plotDataFile = await exportPlotAsDataFileService(
      dataLayerId,
      plotId,
      normalizedFormat
    );

    const safeFileName = plotDataFile.fileName
      .replaceAll(/["\r\n]/g, '')
      .replaceAll(/[^\w\s.-]/g, '_');

    const encodedFileName = encodeURIComponent(safeFileName);

    const responseData =
      normalizedFormat === ExportFormat.XML
        ? sanitizeXmlResponse(plotDataFile.data)
        : sanitizeResponse(plotDataFile.data);

    return res
      .header('Content-Type', plotDataFile.mimeType)
      .header(
        'Content-Disposition',
        `attachment; filename="${safeFileName}"; filename*=UTF-8''${encodedFileName}`
      )
      .header('Cache-Control', 'no-cache')
      .header('X-Content-Type-Options', 'nosniff')
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(responseData);
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send(
        sanitizeResponse({
          error: 'Not Found',
          details: 'Plot or DataLayer not found',
        })
      );
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error exporting plot data',
    });
  }
};

function validateImageFormat(format: string): format is ExportImageFormat {
  return Object.values(ExportImageFormat).includes(format as ExportImageFormat);
}

export const exportPlotAsImage = async (
  req: FastifyRequest<{
    Params: PlotParams;
    Querystring: { format?: string; width?: number; height?: number };
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'exportPlotAsImage';
  try {
    const { dataLayerId, plotId } = req.params;
    const { format, width, height } = req.query;

    if (!isValidUUID(dataLayerId) || !isValidUUID(plotId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameters "dataLayerId" and "plotId" are missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error exporting plot as image',
        details: 'dataLayerId and plotId are required',
      });
    }

    const normalizedFormat = format!.toLowerCase();

    if (!validateImageFormat(normalizedFormat)) {
      req.raw.context!.errorMessage = `Request validation failed: invalid image format provided. Expected one of: ${Object.values(ExportImageFormat).join(', ')}, got: ${format}`;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Invalid format',
        details: `Format must be one of: ${Object.values(ExportImageFormat).join(', ')}. Got: ${format}`,
      });
    }

    const plotImageBuffer = await exportPlotAsImageService(
      dataLayerId,
      plotId,
      normalizedFormat,
      width,
      height
    );

    const mimeTypes: Record<string, string> = {
      png: 'image/png',
      jpeg: 'image/jpeg',
      svg: 'image/svg+xml',
    };

    const extensions: Record<string, string> = {
      png: 'png',
      jpeg: 'jpg',
      svg: 'svg',
    };

    return res
      .header('Content-Type', mimeTypes[normalizedFormat])
      .header(
        'Content-Disposition',
        `attachment; filename="plot_${plotId}.${extensions[normalizedFormat]}"`
      )
      .header('Cache-Control', 'no-cache')
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(plotImageBuffer);
  } catch (error) {    
    serializeErrorForLogging(req, error);
    if (error instanceof Error) {
      if (error.message.toLocaleLowerCase().includes('data layer not found')) {
        req.raw.context!.errorMessage = 'Data layer not found in database';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: 'Error exporting plot as image', details: 'Data layer not found' });
      }
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error exporting plot as image',
    });
  }
};

export const checkPlotDependencies = async (
  req: FastifyRequest<{
    Params: PlotParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'checkPlotDependencies';
  try {
    const { dataLayerId, plotId } = req.params;

    if (!isValidUUID(dataLayerId) || !isValidUUID(plotId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameters "dataLayerId" and "plotId" are missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error checking plot dependencies',
        details: 'dataLayerId and plotId are required',
      });
    }

    const dependencies = await checkPlotDependenciesService(
      dataLayerId,
      plotId
    );
    const hasDependencies = (dependencies?.Plot?.Maps?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (
        error.message === 'Plot not found' ||
        error.message === 'Data layer not found'
      ) {
        req.raw.context!.errorMessage = error.message;
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error checking Plot dependencies',
          details: 'Plot or DataLayer not found',
        });
      }
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking plot dependencies',
    });
  }
};

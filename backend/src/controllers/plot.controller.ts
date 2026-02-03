// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { DataLayer } from '@models/dataLayer.model.js';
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
  sanitizeResponse,
  sanitizeXmlResponse,
} from '../utils/sanitizeResponse.js';

export const createPlot = async (
  req: FastifyRequest<{ Body: PlotBody; Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataLayerId } = req.params;
    if (!dataLayerId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataLayerId is required' });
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
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('DataLayer not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating plot',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error creating plot',
    });
  }
};

export const listPlots = async (
  req: FastifyRequest<PlotListRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataLayerId } = req.params;
    if (!dataLayerId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plots',
        details: 'DataLayerId is required',
      });
    }

    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error fetching plots',
          details: 'Invalid filters format',
        });
      }
    }

    const plotList = await listPlotsService(dataLayerId, filters);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(plotList));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('DataLayer not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plots',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error listing plots',
    });
  }
};

export const listPlotById = async (
  req: FastifyRequest<{ Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataLayerId, plotId } = req.params;
    if (!dataLayerId || !plotId) {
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
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    if (errorMessage.includes('Plot not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plot by Id',
        details: errorMessage,
      });
    }

    if (errorMessage.includes('DataLayer not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plot by Id',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching plot by Id',
    });
  }
};

export const findDataLayerByName = async (
  req: FastifyRequest<{ Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  const ERROR_MSG = 'Error fetching plot by name';
  try {
    const { dataLayerId, plotName } = req.params;
    if (!dataLayerId || !plotName) {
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
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('DataLayer not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_MSG,
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: ERROR_MSG,
    });
  }
};

export const updatePlot = async (
  req: FastifyRequest<PlotRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataLayerId, plotId } = req.params;
    if (!dataLayerId || !plotId) {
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
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('DataLayer not found') ||
      errorMessage.includes('Plot not found')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating plot',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error updating plot',
    });
  }
};

export const deletePlot = async (
  req: FastifyRequest<{ Params: PlotParams }>,
  res: FastifyReply
): Promise<void> => {
  const transaction = await DataLayer.sequelize!.transaction();

  try {
    const { dataLayerId, plotId } = req.params;
    if (!dataLayerId || !plotId) {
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
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('DataLayer not found') ||
      errorMessage.includes('Plot not found')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting plot',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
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
  try {
    const { dataLayerId, plotId } = req.params;
    const { format } = req.query;

    if (!dataLayerId || !plotId) {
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
    req.log.error(error);

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('not found') ||
      errorMessage.includes('DataLayer not found') ||
      errorMessage.includes('Plot not found')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send(
        sanitizeResponse({
          error: 'Not Found',
          details: errorMessage,
        })
      );
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send(
      sanitizeResponse({
        error: 'Error exporting plot data',
        details: errorMessage,
      })
    );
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
  try {
    const { dataLayerId, plotId } = req.params;
    const { format, width, height } = req.query;

    if (!dataLayerId || !plotId) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error exporting plot as image',
        details: 'dataLayerId and plotId are required',
      });
    }

    const normalizedFormat = format!.toLowerCase();

    if (!validateImageFormat(normalizedFormat)) {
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
    req.log.error(error);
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
  try {
    const { dataLayerId, plotId } = req.params;

    if (!dataLayerId || !plotId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataLayerId and plotId are required' });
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
    console.error('Check plot dependencies error:', error);
    if (error instanceof Error) {
      if (
        error.message === 'Plot not found' ||
        error.message === 'DataLayer not found'
      ) {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: error.message });
      }
      if (error.message.includes('is required')) {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: error.message });
      }
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking plot dependencies',
    });
  }
};

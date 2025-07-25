import { Plot } from '@models/plot.model.js';
import {
  createPlotService,
  deletePlotService,
  findPlotByNameService,
  listPlotByIdService,
  listPlotsService,
  updatePlotService,
} from '@services/plot.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { authProvider } from '../providers/provider-resolver.js';
import {
  PlotBody,
  PlotListRoute,
  PlotParams,
  PlotRoute,
} from '../types/plots.type.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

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
  try {
    const { dataLayerId, plotName } = req.params;
    if (!dataLayerId || !plotName) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plot by name',
        details: 'dataLayerId and plotName are required',
      });
    }

    const plot = await findPlotByNameService(dataLayerId, plotName);

    if (!plot) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([]);
    }

    const sanitizedPlot = sanitizeResponse(plot);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send([sanitizedPlot]);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('DataLayer not found')) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching plot by name',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching plot by name',
    });
  }
};

export const updatePlot = async (
  req: FastifyRequest<PlotRoute>,
  res: FastifyReply
): Promise<void> => {
  const transaction = await Plot.sequelize?.transaction();
  try {
    const { dataLayerId, plotId } = req.params;
    if (!dataLayerId || !plotId) {
      await transaction!.rollback();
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
      plotId,
      transaction
    );

    await transaction!.commit();
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(updatedPlot));
  } catch (error) {
    await transaction!.rollback();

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
  const transaction = await Plot.sequelize?.transaction();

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

    await transaction!.commit();

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await transaction!.rollback();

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

import { createPlotService } from '@services/plot.service';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { authProvider } from '../providers/provider-resolver';
import { PlotBody, PlotParams } from '../types/plots.type';
import { sanitizeResponse } from '../utils/sanitizeResponse';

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
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating plot',
      details: errorMessage,
    });
  }
};

import { createDataLayerService } from '@services/dataLayer.service';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { DataLayerBody } from '../types/dataLayer.types';

export const createDataLayer = async (
  req: FastifyRequest<{ Body: DataLayerBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    if (!req.body) {
      res.status(400).send({ error: 'Request body is required' });
      return;
    }

    const createdLayer = await createDataLayerService(req.body);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(createdLayer);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating data layer',
      details: errorMessage,
    });
  }
};

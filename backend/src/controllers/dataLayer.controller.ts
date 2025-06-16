import {
  createDataLayerService,
  getDataLayerByIdService,
  listDataLayersService,
} from '@services/dataLayer.service';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import sanitizeHtml from 'sanitize-html';
import { DataLayerBody, DataLayerParams } from '../types/dataLayer.types';
import { FilterRoute } from '../types/filter.type';

const sanitizeData = (data: any): any => {
  if (typeof data === 'string') {
    return sanitizeHtml(data, {
      allowedTags: [],
      allowedAttributes: {},
    });
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeData(item));
  }
  if (typeof data === 'object' && data !== null) {
    const sanitizedObject: { [key: string]: any } = {};
    Object.keys(data).forEach((key) => {
      sanitizedObject[key] = sanitizeData(data[key]);
    });
    return sanitizedObject;
  }
  return data;
};

export const createDataLayer = async (
  req: FastifyRequest<{ Body: DataLayerBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    if (!req.body) {
      res.status(400).send({ error: 'Request body is required' });
      return;
    }
    const sanitizedBody = sanitizeData(req.body);

    const createdLayer = await createDataLayerService(sanitizedBody);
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

export const getDataLayerById = async (
  req: FastifyRequest<{ Params: DataLayerParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataLayerId } = req.params;

    if (!dataLayerId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataLayerId is required' });
    }

    const dataLayer = await getDataLayerByIdService(dataLayerId);

    if (!dataLayer) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
        .send({ error: 'Data layer not found' });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(dataLayer);
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error retrieving data layer',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const listDataLayers = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch (error) {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Invalid filters format',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const responses = await listDataLayersService(filters);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(responses);
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error listing data layers',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

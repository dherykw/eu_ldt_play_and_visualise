import { Map } from '@models/map.model.js';
import {
  createMapService,
  deleteMapService,
  getMapByIdService,
  getMapByNameService,
  listMapsService,
  updateMapService,
} from '@services/map.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { authProvider } from '../providers/provider-resolver.js';
import { MapBody, MapParams } from '../types/map.types.js';
import { FilterRoute } from '../types/filter.type.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

export const createMap = async (
  req: FastifyRequest<{ Body: MapBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    if (!req.body) {
      res.status(400).send({ error: 'Request body is required' });
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const createdMap = await createMapService(req.body, userInfo.sub);

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(createdMap));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating map',
      details: errorMessage,
    });
  }
};

export const getMapById = async (
  req: FastifyRequest<{ Params: MapParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { mapId } = req.params;

    if (!mapId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId is required' });
    }

    const map = await getMapByIdService(mapId);

    if (!map) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'map not found' });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(map));
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error retrieving map',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const listMaps = async (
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

    const responses = await listMapsService(filters);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error listing maps',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const updateMap = async (
  req: FastifyRequest<{ Params: MapParams; Body: MapBody }>,
  res: FastifyReply
): Promise<void> => {
  const t = await Map.sequelize?.transaction();

  try {
    const { mapId } = req.params;

    if (!mapId) {
      await t!.rollback();
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'mapId is required' });
    }

    if (!req.body) {
      await t!.rollback();
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Request body is required' });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const updatedMap = await updateMapService(mapId, req.body, userInfo.sub, t);

    if (!updatedMap) {
      await t!.rollback();
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Map not found',
      });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(updatedMap));
  } catch (error) {
    await t!.rollback();
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating map',
      details: errorMessage,
    });
  }
};

export const deleteMap = async (
  req: FastifyRequest<{ Params: MapParams }>,
  res: FastifyReply
): Promise<void> => {
  const { mapId } = req.params;

  if (!mapId) {
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'mapId is required' });
  }

  try {
    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );
    const result = await deleteMapService(mapId, userInfo.sub);

    if (!result) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'map not found' });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting map',
      details: errorMessage,
    });
  }
};

export const getMapByName = async (
  req: FastifyRequest<{ Params: { name: string } }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { name } = req.params;

    if (!name) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Name is required' });
    }

    const map = await getMapByNameService(name);
    const sanitizeMap = sanitizeResponse(map);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeMap ? [sanitizeMap] : []);
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error retrieving map by name',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

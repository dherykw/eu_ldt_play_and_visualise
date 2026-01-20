// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { DataLayer } from '@models/dataLayer.model.js';
import {
  checkDataLayerDependenciesService,
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  getDataLayerByNameService,
  listDataLayersService,
  updateDataLayerService,
} from '@services/dataLayer.service.js';
import {
  fetchDataLayerData,
  getDataFromAPI,
  getDataFromDB,
} from '@services/dataLayerData.service.js';
import {
  streamDataLayerData,
  Streamer,
} from '@services/dataLayerDataStream.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { authProvider } from '../providers/provider-resolver.js';
import {
  DataLayerBody,
  DataLayerDataType,
  DataLayerParams,
} from '../types/dataLayer.types.js';
import { FilterRoute } from '../types/filter.type.js';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import { getUCSToken } from '../utils/dataLayerData/getUCSToken.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

export const createDataLayer = async (
  req: FastifyRequest<{ Body: DataLayerBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    if (!req.body) {
      res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Request body is required' });
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const createdLayer = await createDataLayerService(req.body, userInfo.sub);

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_CREATED)
      .send(sanitizeResponse(createdLayer));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('DataSource not found') ||
      errorMessage.includes('Municipality not found')
    ) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating data layer',
        details: errorMessage,
      });
    }

    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error creating data layer',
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
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Data layer not found' });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(dataLayer));
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error retrieving data layer by ID',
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
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error retrieving data layers',
          details: 'Invalid filters format',
        });
      }
    }

    const responses = await listDataLayersService(filters);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error listing data layers',
    });
  }
};

export const updateDataLayer = async (
  req: FastifyRequest<{ Params: DataLayerParams; Body: DataLayerBody }>,
  res: FastifyReply
): Promise<void> => {
  const t = await DataLayer.sequelize?.transaction();

  try {
    const { dataLayerId } = req.params;

    if (!dataLayerId) {
      await t!.rollback();
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataLayerId is required' });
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

    const updatedDataLayer = await updateDataLayerService(
      dataLayerId,
      req.body,
      userInfo.sub,
      t
    );

    if (!updatedDataLayer) {
      await t!.rollback();
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'DataLayer not found',
      });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(updatedDataLayer));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('DataSource not found') ||
      errorMessage.includes('Municipality not found') ||
      errorMessage.includes('DataLayer not found') ||
      errorMessage.includes('Municipality is required')
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating data layer',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error updating data layer',
    });
  }
};

export const deleteDataLayer = async (
  req: FastifyRequest<{ Params: DataLayerParams }>,
  res: FastifyReply
): Promise<void> => {
  const { dataLayerId } = req.params;

  const transaction = await DataLayer.sequelize?.transaction();

  if (!dataLayerId) {
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'dataLayerId is required' });
  }

  try {
    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );
    const result = await deleteDataLayerService(
      dataLayerId,
      userInfo.sub,
      transaction
    );

    if (!result) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
        .send({ error: 'Data layer not found' });
    }

    await transaction?.commit();

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await transaction?.rollback();
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('DataLayer not found')) {
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting data layer',
        details: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error deleting data layer',
    });
  }
};

export const getDataLayerByName = async (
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

    const dataLayer = await getDataLayerByNameService(name);
    const sanitizeDataLayer = sanitizeResponse(dataLayer);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeDataLayer ? [sanitizeDataLayer] : []);
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error retrieving data layer by name',
    });
  }
};

export const getDataLayerData = async (
  req: FastifyRequest<{
    Params: DataLayerParams;
    Querystring: { type?: DataLayerDataType };
  }>,
  res: FastifyReply
): Promise<void> => {
  let streamer: Streamer | undefined;
  try {
    const { dataLayerId } = req.params;

    if (!dataLayerId) {
      res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataLayerId is required' });
      return undefined;
    }

    // Check if the client accepts Server-Sent Events
    const acceptHeader = req.headers.accept;
    const isSSE = acceptHeader?.includes('text/event-stream');

    const type = Object.values(DataLayerDataType).includes(
      req.query.type as DataLayerDataType
    )
      ? req.query.type
      : DataLayerDataType.GEO;

    if (isSSE) {
      res.raw.writeHead(HTTP_CONSTANTS.HTTP_STATUS_OK, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache,no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': process.env.FRONTEND_URL!,
        'Access-Control-Allow-Credentials': 'true',
        'X-Accel-Buffering': 'no',
        'X-No-Compression': 'true',
      });

      streamer = {
        write: (formattedData: object) => {
          res.sse(formattedData);
        },
        close: () => {
          res.sseContext.source.end();
        },
        onClientDisconnect: (callback: () => void) => {
          req.socket.on('close', callback);
        },
        registerCleanup: () => {},
        executeCleanup: () => {},
      };

      await streamDataLayerData(dataLayerId, streamer, {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      });
      return undefined;
    }

    // REST logic if not SSE
    const { data, properties, errors, bounds } = await fetchDataLayerData(
      dataLayerId,
      {
        getDataFromDB,
        getAPIAuthInfo,
        getDataFromAPI,
        getUCSToken,
      },
      type
    );

    res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ data, properties, errors, bounds });
    return undefined;
  } catch (error: any) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (streamer) {
      // If SSE headers were sent, send an SSE error event
      streamer.write({
        error: 'Error retrieving data layer data',
        details: errorMessage,
      });
      streamer.close();
      return undefined;
    }
    // Otherwise, send a standard HTTP error response
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error retrieving data layer data',
      details: errorMessage,
    });
    return undefined;
  }
};

export const checkDataLayerDependencies = async (
  req: FastifyRequest<{
    Params: DataLayerParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataLayerId } = req.params;

    if (!dataLayerId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataLayerId is required' });
    }

    const dependencies = await checkDataLayerDependenciesService(dataLayerId);
    const hasDependencies =
      (dependencies?.DataLayer?.Maps?.length ?? 0) > 0 ||
      (dependencies?.DataLayer?.Plots?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    console.error('Check data layer dependencies error:', error);
    if (error instanceof Error) {
      if (error.message === 'Data layer not found') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: error.message });
      }
    }

    const errorMessage = error instanceof Error ? error.message : String(error);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking data layer dependencies',
      details: errorMessage,
    });
  }
};

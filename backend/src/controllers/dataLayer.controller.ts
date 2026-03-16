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
import { validate as isValidUUID } from 'uuid';
import { authProvider } from '../providers/provider-resolver.js';
import {
  DataLayerBody,
  DataLayerDataType,
  DataLayerParams,
} from '../types/dataLayer.types.js';
import { FilterRoute } from '../types/filter.type.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import { getUCSToken } from '../utils/dataLayerData/getUCSToken.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const FILE = 'dataLayer.controller.ts';

export const createDataLayer = async (
  req: FastifyRequest<{ Body: DataLayerBody }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'createDataLayer';
  try {
    if (!req.body) {
      req.raw.context!.errorMessage =
        'Request validation failed: required request body is missing';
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
    const errorMessage = String(error);

    if (
      errorMessage.includes('DataSource not found') ||
      errorMessage.includes('Municipality not found')
    ) {
      req.raw.context!.errorMessage = errorMessage;
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating data layer',
        details: 'The requested resource was not found',
      });
      return;
    }

    if (errorMessage.includes('Data layer name already exists')) {
      req.raw.context!.errorMessage = errorMessage;
      res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error creating data layer',
        details: 'Data layer name already exists',
      });
      return;
    }

    serializeErrorForLogging(req, error);
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating data layer',
    });
  }
};

export const getDataLayerById = async (
  req: FastifyRequest<{ Params: DataLayerParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getDataLayerById';
  try {
    const { dataLayerId } = req.params;

    if (!isValidUUID(dataLayerId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataLayerId" is missing';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error fetching data layer', details: 'Data layer not found'});
    }

    const dataLayer = await getDataLayerByIdService(dataLayerId);

    if (!dataLayer) {
      req.raw.context!.errorMessage =
        'Data retrieval failed: no datalayer record found for the provided dataLayerId in the database';
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error fetching data layer', details: 'Data layer not found' });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(dataLayer));
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error retrieving data layer by ID',
    });
  }
};

export const listDataLayers = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listDataLayers';
  try {
    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      req.raw.context!.errorMessage =
        'User authentication validation failed: UserId is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error listing data layers',
        details: 'UserId is required',
      });
    }

    let filters;
    try {
      filters = getFilters(req.query.filters, DataLayer);
    } catch {
      req.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error listing data layers',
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

    const result = await listDataLayersService(filters, page, pageSize, select);

    const responseData = Array.isArray(result)
      ? result
      : {
          data: result.dataLayers,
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
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error listing data layers',
    });
  }
};

export const updateDataLayer = async (
  req: FastifyRequest<{ Params: DataLayerParams; Body: DataLayerBody }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'updateDataLayer';
  const t = await DataLayer.sequelize?.transaction();

  try {
    const { dataLayerId } = req.params;

    if (!isValidUUID(dataLayerId) || !req.body) {
      await t!.rollback();
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataLayerId" or request body is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating data layer',
        details: 'dataLayerId and request body are required',
      });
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
      req.raw.context!.errorMessage =
        'Data retrieval failed: DataLayer not found for the provided dataLayerId';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating data layer',
        details: 'Data layer not found',
      });
    }

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(updatedDataLayer));
  } catch (error) {
    const errorMessage = String(error);

    if (
      errorMessage.includes('not found') ||
      errorMessage.includes('is required')
    ) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating data layer',
        details: 'The requested resource was not found',
      });
    }

    if (errorMessage.includes('Data layer name already exists')) {
      req.raw.context!.errorMessage = errorMessage;
      res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error creating data layer',
        details: 'Data layer name already exists',
      });
      return;
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating data layer',
    });
  }
};

export const deleteDataLayer = async (
  req: FastifyRequest<{ Params: DataLayerParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'deleteDataLayer';
  const { dataLayerId } = req.params;

  const transaction = await DataLayer.sequelize?.transaction();

  if (!isValidUUID(dataLayerId)) {
    req.raw.context!.errorMessage =
      'Request validation failed: required path parameter "dataLayerId" is missing';
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error deleting dataLayer',
      details: 'dataLayerId is required',
    });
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
      req.raw.context!.errorMessage =
        'Data retrieval failed: DataLayer not found for deletion';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Error deleting data layer',
        details: 'Data layer not found',
      });
    }

    await transaction?.commit();

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await transaction?.rollback();
    const errorMessage = String(error);

    if (errorMessage.includes('DataLayer not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting data layer',
        details: 'The requested resource was not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting data layer',
    });
  }
};

export const getDataLayerByName = async (
  req: FastifyRequest<{ Params: { name: string } }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getDataLayerByName';
  try {
    const { name } = req.params;

    if (!name) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "name" is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error retrieving data layer by name',
        details: 'Name is required',
      });
    }

    const dataLayer = await getDataLayerByNameService(name);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(
        dataLayer
          ? [sanitizeResponse({ id: dataLayer.id, name: dataLayer.name })]
          : []
      );
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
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
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getDataLayerData';
  let streamer: Streamer | undefined;
  try {
    const { dataLayerId } = req.params;

    if (!isValidUUID(dataLayerId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataLayerId" is missing';
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error retrieving data layer data',
        details: 'dataLayerId is required',
      });
      return undefined;
    }

    const dataLayer = await getDataLayerByIdService(dataLayerId);

    if (!dataLayer) {
      req.raw.context!.errorMessage =
        'Data retrieval failed: no datalayer record found for the provided dataLayerId in the database';
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error retrieving data layer data',
        details: 'Data layer not found',
      });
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
    const { data, properties, errors, bounds, attribution } =
      await fetchDataLayerData(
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
      .send({ data, properties, errors, bounds, attribution });
    return undefined;
  } catch (error: any) {
    const errorMessage = String(error);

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
    req.raw.context!.errorMessage = errorMessage;
    res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error retrieving data layer data',
      details:
        'The requested resource was not found or an error occurred while fetching the data',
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
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'checkDataLayerDependencies';
  const ERROR_MESSAGE = 'Error checking data layer dependencies';
 
  try {
    const { dataLayerId } = req.params;

    if (!isValidUUID(dataLayerId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataLayerId" is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_MESSAGE,
        details: 'dataLayerId is required',
      });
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
    if (error instanceof Error) {
      if (error.message === 'Data layer not found') {
        req.raw.context!.errorMessage = 'Data layer not found in database';
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: ERROR_MESSAGE, details: 'Data layer not found' });
      }
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: ERROR_MESSAGE,
    });
  }
};

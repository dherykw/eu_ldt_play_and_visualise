// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Victor J. Ruiperez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { validate as isValidUUID } from 'uuid';
import { DataSource } from '../models/dataSource.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import {
  checkDataSourceDependenciesService,
  createDataSourceService,
  deleteDataSourceService,
  getDataSourceByIdService,
  getDataSourceByNameService,
  listDataSourcesService,
  updateDataSourceService,
} from '../services/data-source.service.js';
import { DataSourceBody, DataSourceParams } from '../types/dataSource.types.js';
import { FilterRoute } from '../types/filter.type.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';

const FILE = 'datasource.controller.ts';
const ERROR_NOT_FOUND = 'Data source not found for the provided dataSourceId'

export const createDataSource = async (
  req: FastifyRequest<{ Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'createDataSource';
  try {
    const response = await createDataSourceService(
      req.body,
      req.cookies.access_token
    );

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(response);
  } catch (error: unknown) {
    const errorMessage = String(error);

    if (
      errorMessage === 'Invalid source type' ||
      errorMessage === 'Invalid security type'
    ) {
      req.raw.context!.errorMessage = errorMessage;

      let details = '';
      if (errorMessage === 'Invalid source type') {
        details = 'The provided source type is invalid';
      } else if (errorMessage === 'Invalid security type') {
        details = 'The provided security type is invalid';
      }

      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error creating data source', details: details });
    }

    if (errorMessage.toLocaleLowerCase().includes('data source name already exists')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error creating data source',
        details: 'A data source with this name already exists',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating data source',
    });
  }
};

export const listDataSources = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listDataSources';
  try {
    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      req.raw.context!.errorMessage =
        'User authentication validation failed: UserId is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error listing data sources',
        details: 'UserId is required',
      });
    }

    let filters;
    try {
      filters = getFilters(req.query.filters, DataSource);
    } catch {
      req.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error listing data sources',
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

    const result = await listDataSourcesService(
      filters,
      req.cookies.access_token,
      page,
      pageSize,
      select
    );

    const dataSources = Array.isArray(result) ? result : result.dataSources;

    const responseData = Array.isArray(result)
      ? dataSources
      : {
          data: dataSources,
          pagination: {
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: Math.ceil(result.total / result.pageSize),
          },
        };

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(responseData);
  } catch (error: unknown) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error listing data sources',
    });
  }
};

export const getDataSourceById = async (
  req: FastifyRequest<{ Params: DataSourceParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getDataSourceById';
  const ERROR_FETCHING = 'Error fetching data source';
  try {
    const { dataSourceId } = req.params;

    if (!isValidUUID(dataSourceId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: "dataSourceId" is not a valid UUID';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_FETCHING,
        details: 'dataSourceId is required',
      });
    }

    const response = await getDataSourceByIdService(
      dataSourceId,
      req.cookies.access_token
    );

    if (!response) {
      req.raw.context!.errorMessage = ERROR_NOT_FOUND;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_FETCHING,
        details: ERROR_NOT_FOUND,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error: unknown) {
    const errorMessage = String(error);

    if (errorMessage.toLocaleLowerCase().includes('data source not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: ERROR_FETCHING,
        details: ERROR_NOT_FOUND,
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: ERROR_FETCHING,
    });
  }
};

export const deleteDataSource = async (
  req: FastifyRequest<{
    Params: DataSourceParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'deleteDataSource';
  
  const { dataSourceId } = req.params;

  if (!isValidUUID(dataSourceId)) {
    req.raw.context!.errorMessage =
      'Request validation failed: "dataSourceId" is not a valid UUID';
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error deleting data source',
      details: 'dataSourceId is required',
    });
  }

  const transaction = await DataSource.sequelize?.transaction();

  try {
    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    await deleteDataSourceService(
      dataSourceId,
      req.cookies.access_token,
      userInfo.sub,
      transaction
    );

    await transaction?.commit();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error: unknown) {
    await transaction?.rollback();
    const errorMessage = String(error);

    if (errorMessage.toLocaleLowerCase().includes('datasource not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting data source',
        details: ERROR_NOT_FOUND,
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting data source',
    });
  }
};

export const getDataSourceByName = async (
  req: FastifyRequest<{ Params: { name: string } }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getDataSourceByName';
  try {
    const { name } = req.params;

    const dataSource = await getDataSourceByNameService(name);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(dataSource ? [dataSource] : []);
  } catch (error: unknown) {
    const errorMessage = String(error);

    if (errorMessage === 'Name is required') {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching data source by name',
        details: 'Name is required',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching data source by name',
    });
  }
};

export const updateDataSource = async (
  req: FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'updateDataSource';
  try {
    const { dataSourceId } = req.params;

    if (!isValidUUID(dataSourceId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataSourceId" is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating data source',
        details: 'dataSourceId is required',
      });
    }

    const updated = await updateDataSourceService(
      dataSourceId,
      req.body,
      req.cookies.access_token
    );

    if (!updated) {
      req.raw.context!.errorMessage =
        'Data retrieval failed: no data source record found for the provided dataSourceId in the database';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating data source',
        details: ERROR_NOT_FOUND,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(updated);
  } catch (error: unknown) {
    const errorMessage = String(error);

    if(errorMessage.toLocaleLowerCase().includes('data source name already exists')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error updating data source',
        details: 'A data source with this name already exists',
      });
    }
    
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating data source',
    });
  }
};

export const checkDataSourceDependencies = async (
  req: FastifyRequest<{
    Params: DataSourceParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'checkDataSourceDependencies';
  try {
    const { dataSourceId } = req.params;

    if (!isValidUUID(dataSourceId)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "dataSourceId" is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error checking data source dependencies',
        details: 'dataSourceId is required',
      });
    }

    const dependencies = await checkDataSourceDependenciesService(dataSourceId);
    const hasDependencies =
      (dependencies?.DataSource?.DataLayers?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    const errorMessage = String(error);

    if (errorMessage.toLocaleLowerCase().includes('data source not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error checking data source dependencies',
        details: ERROR_NOT_FOUND,
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking data source dependencies',
    });
  }
};

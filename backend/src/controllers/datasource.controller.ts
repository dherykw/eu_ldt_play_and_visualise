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
import { FilterParams, FilterRoute } from '../types/filter.type.js';

export const createDataSource = async (
  req: FastifyRequest<{ Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const response = await createDataSourceService(
      req.body,
      req.cookies.access_token
    );

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(response);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (
        error.message === 'Invalid source type' ||
        error.message === 'Invalid security type' ||
        error.message === 'Data source name already exists'
      ) {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
          .send({ error: error.message });
      }
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating data source',
    });
  }
};

export const listDataSources = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    let filters: FilterParams[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Invalid filters format',
        });
      }
    }

    const responses = await listDataSourcesService(
      filters,
      req.cookies.access_token
    );
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(responses);
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error listing data sources',
    });
  }
};

export const getDataSourceById = async (
  req: FastifyRequest<{ Params: DataSourceParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataSourceId } = req.params;

    if (!dataSourceId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataSourceId is required' });
    }

    const response = await getDataSourceByIdService(
      dataSourceId,
      req.cookies.access_token
    );

    if (!response) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Data source not found' });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Data source not found') {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error fetching data source', details: error.message });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching data source',
    });
  }
};

export const deleteDataSource = async (
  req: FastifyRequest<{
    Params: DataSourceParams;
    Querystring: { deleteConfirmation?: boolean };
  }>,
  res: FastifyReply
): Promise<void> => {
  const transaction = await DataSource.sequelize?.transaction();

  try {
    const { dataSourceId } = req.params;
    const { deleteConfirmation = false } = req.query;

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const result = await deleteDataSourceService(
      dataSourceId,
      req.cookies.access_token,
      deleteConfirmation,
      userInfo.sub,
      transaction
    );

    if (result?.dependencies) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Cannot delete data source',
        details:
          'Data source has associated data layers. Please remove all associations before deleting.',
        dependencies: result.dependencies,
      });
    }

    await transaction?.commit();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error: unknown) {
    await transaction?.rollback();
    console.error('Delete data source error:', error);
    if (error instanceof Error && error.message === 'dataSource not found') {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error deleting data source', details: error.message });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error deleting data source',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const getDataSourceByName = async (
  req: FastifyRequest<{ Params: { name: string } }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { name } = req.params;

    const dataSource = await getDataSourceByNameService(name);

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(dataSource ? [dataSource] : []);
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Name is required') {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: error.message });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching data source by name',
    });
  }
};

export const updateDataSource = async (
  req: FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataSourceId } = req.params;

    if (!dataSourceId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataSourceId is required' });
    }

    const updated = await updateDataSourceService(
      dataSourceId,
      req.body,
      req.cookies.access_token
    );

    if (!updated) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
        .send({ error: 'Data source not found' });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(updated);
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating data source',
      details: (error as Error).message,
    });
  }
};

export const checkDataSourceDependencies = async (
  req: FastifyRequest<{
    Params: DataSourceParams;
  }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { dataSourceId } = req.params;

    if (!dataSourceId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataSourceId is required' });
    }

    const dependencies = await checkDataSourceDependenciesService(dataSourceId);
    const hasDependencies =
      (dependencies?.DataSource?.DataLayers?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: dependencies ?? null,
    });
  } catch (error: unknown) {
    console.error('Check data source dependencies error:', error);
    if (error instanceof Error) {
      if (error.message === 'Data source not found') {
        return res
          .status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND)
          .send({ error: error.message });
      }
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking data source dependencies',
      details: (error as Error).message,
    });
  }
};

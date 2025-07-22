import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';

import { DataSource } from '../models/dataSource.model.js';
import {
  createDataSourceService,
  deleteDataSourceService,
  getDataSourceByIdService,
  getDataSourceByNameService,
  listDataSourcesService,
  updateDataSourceService,
} from '../services/data-source.service.js';

import { DataSourceBody, DataSourceParams } from '../types/dataSource.types.js';
import { FilterParams, FilterRoute } from '../types/filter.type.js';

// Create a new data source
export const createDataSource = async (
  req: FastifyRequest<{ Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  const t = await DataSource.sequelize?.transaction();

  try {
    const response = await createDataSourceService(
      req.body,
      t,
      req.cookies.access_token
    );
    await t!.commit();
    return res.status(201).send(response);
  } catch (error) {
    await t!.rollback();
    if (
      error instanceof Error &&
      (error.message === 'Invalid source type' ||
        error.message === 'Invalid security type')
    ) {
      return res.status(400).send({ error: error.message });
    }
    return res.status(500).send({
      error: 'Error creating data source',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// List all data sources
export const listDataSources = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    let filters: FilterParams[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch (error) {
        return res.status(400).send({
          error: 'Invalid filters format',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const responses = await listDataSourcesService(
      filters,
      req.cookies.access_token
    );
    return res.status(200).send(responses);
  } catch (error) {
    return res.status(500).send({
      error: 'Error listing data sources',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// Get a data source by ID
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
      return res.status(404).send({ error: 'Data source not found' });
    }

    return res.status(200).send(response);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage === 'dataSourceId is required' ||
      errorMessage === 'Data source not found'
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: errorMessage,
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching data source',
      details: errorMessage,
    });
  }
};

// Delete a data source by ID
export const deleteDataSource = async (
  req: FastifyRequest<{ Params: DataSourceParams }>,
  res: FastifyReply
): Promise<void> => {
  const t = await DataSource.sequelize?.transaction();

  try {
    const { dataSourceId } = req.params;

    if (!dataSourceId) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataSourceId is required' });
    }

    const result = await deleteDataSourceService(
      dataSourceId,
      t,
      req.cookies.access_token
    );

    // if (result?.notFound) {
    //   await t?.rollback();
    //   return res
    //     .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
    //     .send({ error: 'Data source not found' });
    // }

    if (result?.hasAssociations) {
      await t?.rollback();
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Cannot delete data source',
        details:
          'Data source has associated municipalities or data layers. Please remove all associations before deleting.',
      });
    }

    await t?.commit();
    return res.status(204).send();
  } catch (error) {
    await t?.rollback();
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage === 'dataSourceId is required' ||
      errorMessage === 'dataSource not found'
    ) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: errorMessage,
      });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting data source',
      details: errorMessage,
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

    return res.status(200).send(dataSource ? [dataSource] : []);
  } catch (error) {
    if (error instanceof Error && error.message === 'Name is required') {
      return res.status(400).send({ error: error.message });
    }
    return res.status(500).send({
      error: 'Error fetching data source by name',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const updateDataSource = async (
  req: FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>,
  res: FastifyReply
): Promise<void> => {
  const t = await DataSource.sequelize?.transaction();

  try {
    const { dataSourceId } = req.params;
    if (!dataSourceId) {
      await t?.rollback();
      return res.status(400).send({ error: 'dataSourceId is required' });
    }

    const updated = await updateDataSourceService(
      dataSourceId,
      req.body,
      t,
      req.cookies.access_token
    );

    if (!updated) {
      await t?.rollback();
      return res.status(404).send({ error: 'Data source not found' });
    }

    await t?.commit();
    return res.status(200).send(updated);
  } catch (error) {
    await t?.rollback();
    return res.status(500).send({
      error: 'Error updating data source',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

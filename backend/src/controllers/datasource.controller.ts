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
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(response);
  } catch (error: unknown) {
    await t!.rollback();
    if (
      error instanceof Error &&
      (error.message === 'Invalid source type' ||
        error.message === 'Invalid security type')
    ) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: error.message });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error creating data source',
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

// Delete a data source by ID
export const deleteDataSource = async (
  req: FastifyRequest<{ Params: DataSourceParams }>,
  res: FastifyReply
): Promise<void> => {
  const t = await DataSource.sequelize?.transaction();

  try {
    const { dataSourceId } = req.params;

    const result = await deleteDataSourceService(
      dataSourceId,
      t,
      req.cookies.access_token
    );

    if (result?.hasAssociations) {
      await t?.rollback();
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Cannot delete data source',
        details:
          'Data source has associated municipalities or data layers. Please remove all associations before deleting.',
      });
    }

    await t?.commit();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error: unknown) {
    await t?.rollback();
    if (error instanceof Error && error.message === 'dataSource not found') {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error deleting data source', details: error.message });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error deleting data source',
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
  const t = await DataSource.sequelize?.transaction();

  try {
    const { dataSourceId } = req.params;
    if (!dataSourceId) {
      await t?.rollback();
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'dataSourceId is required' });
    }

    const updated = await updateDataSourceService(
      dataSourceId,
      req.body,
      t,
      req.cookies.access_token
    );

    if (!updated) {
      await t?.rollback();
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Data source not found' });
    }

    await t?.commit();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(updated);
  } catch {
    await t?.rollback();
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error updating data source',
    });
  }
};

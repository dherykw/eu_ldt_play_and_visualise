import {
  DataSourceSchema,
  deleteDataSourceSchema,
  getDataSourceByNameSchema,
  listResponseSchema,
  singleResponseSchema,
  updateDataSourceSchema,
} from '@schemas/datasource.schema.js';
import { FastifyInstance } from 'fastify';
import {
  createDataSource,
  deleteDataSource,
  getDataSourceById,
  getDataSourceByName,
  listDataSources,
  updateDataSource,
} from '../controllers/datasource.controller.js';
import { DataSourceRoute } from '../types/dataSource.types.js';
import { FilterRoute } from '../types/filter.type.js';
import { Roles } from '../types/roles.enum.js';

export async function datasourceRoutes(server: FastifyInstance) {
  // Route to list all data sources
  server.get<FilterRoute>(
    '/dataSources',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: {
        ...listResponseSchema,
        tags: ['DataSources'],
        summary: 'List all data sources',
        description: 'Returns a list of all configured data sources',
      },
    },
    listDataSources
  );

  // Route to get a data source by ID
  server.get<DataSourceRoute>(
    '/dataSources/:dataSourceId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: {
        ...singleResponseSchema,
        tags: ['DataSources'],
        summary: 'Get a data source by ID',
        description: 'Returns the details of a specific data source by its ID',
      },
    },
    getDataSourceById
  );

  // Route to create a new data source
  server.post<DataSourceRoute>(
    '/dataSources',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN])],
      schema: {
        ...DataSourceSchema,
        summary: 'Create a new data source',
        description:
          'Creates a new data source with the provided configuration',
      },
    },
    createDataSource
  );

  // Route to delete a data source by ID
  server.delete<DataSourceRoute>(
    '/dataSources/:dataSourceId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN])],
      schema: deleteDataSourceSchema,
    },
    deleteDataSource
  );

  server.get<{ Params: { name: string } }>(
    '/dataSources/name/:name',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN])],
      schema: getDataSourceByNameSchema,
    },
    getDataSourceByName
  );

  server.put<DataSourceRoute>(
    '/dataSources/:dataSourceId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN])],
      schema: updateDataSourceSchema,
    },
    updateDataSource
  );
}

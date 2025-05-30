import {
  DataSourceSchema,
  deleteDataSourceSchema,
  getDataSourceByNameSchema,
  listResponseSchema,
  singleResponseSchema,
} from '@schemas/datasource.schema';
import { FastifyInstance } from 'fastify';
import {
  createDataSource,
  deleteDataSource,
  getDataSourceById,
  getDataSourceByName,
  listDataSources,
} from '../controllers/datasource.controller';

export async function datasourceRoutes(server: FastifyInstance) {
  // Route to list all data sources
  server.get(
    '/dataSources',
    {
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
  server.get(
    '/dataSources/:dataSourceId',
    {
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
  server.post(
    '/dataSources',
    {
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
  server.delete(
    '/dataSources/:dataSourceId',
    {
      schema: deleteDataSourceSchema,
    },
    deleteDataSource
  );

  server.get(
    '/dataSources/hola/:name',
    {
      schema: getDataSourceByNameSchema,
    },
    getDataSourceByName
  );
}

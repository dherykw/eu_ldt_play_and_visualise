// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Victor J. Ruiperez
 *   Luis Aviles
 */
import {
  checkDataSourceDependenciesResponseSchema,
  DataSourceSchema,
  deleteDataSourceSchema,
  errorResponseSchema,
  getDataSourceByNameSchema,
  listResponseSchema,
  singleResponseSchema,
  unauthorizedResponseSchema,
  updateDataSourceSchema,
} from '@schemas/datasource.schema.js';
import { FastifyInstance } from 'fastify';
import {
  checkDataSourceDependencies,
  createDataSource,
  deleteDataSource,
  getDataSourceById,
  getDataSourceByName,
  listDataSources,
  updateDataSource,
} from '../controllers/datasource.controller.js';
import {
  DataSourceParams,
  DataSourceRoute,
} from '../types/dataSource.types.js';
import { FilterRoute } from '../types/filter.type.js';
import { Roles } from '../types/roles.enum.js';

export async function datasourceRoutes(server: FastifyInstance) {
  // Route to list all data sources
  server.get<FilterRoute>(
    '/dataSources',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: {
        tags: ['DataSources'],
        summary: 'List all data sources',
        description: 'Returns a list of all configured data sources',
        querystring: {
          type: 'object',
          properties: {
            filters: {
              type: 'string',
              description: 'JSON string of filters to apply',
            },
          },
        },
        response: {
          200: listResponseSchema,
          400: errorResponseSchema,
          401: unauthorizedResponseSchema,
          500: errorResponseSchema,
        },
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
        tags: ['DataSources'],
        summary: 'Get a data source by ID',
        description: 'Returns the details of a specific data source by its ID',
        response: {
          200: singleResponseSchema,
          400: errorResponseSchema,
          401: unauthorizedResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    getDataSourceById
  );

  server.get<DataSourceRoute>(
    '/dataSources/:dataSourceId/check-dependencies',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: {
        tags: ['DataSources'],
        summary: 'Check data source dependencies',
        description:
          'Checks if a data source has dependencies (data layers associated with it)',
        response: {
          200: checkDataSourceDependenciesResponseSchema,
          400: errorResponseSchema,
          401: unauthorizedResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    checkDataSourceDependencies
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
        response: {
          201: (DataSourceSchema.response as any)['201'],
          200: (DataSourceSchema.response as any)['200'],
          400: (DataSourceSchema.response as any)['400'],
          404: (DataSourceSchema.response as any)['404'],
          500: (DataSourceSchema.response as any)['500'],
          401: unauthorizedResponseSchema,
        },
      },
    },
    createDataSource
  );

  // Route to delete a data source by ID
  server.delete<{
    Params: DataSourceParams;
    Querystring: { deleteConfirmation?: boolean };
  }>(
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
      schema: {
        ...getDataSourceByNameSchema,
        response: {
          200: (getDataSourceByNameSchema.response as any)['200'],
          400: (getDataSourceByNameSchema.response as any)['400'],
          500: (getDataSourceByNameSchema.response as any)['500'],
          401: unauthorizedResponseSchema,
        },
      },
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

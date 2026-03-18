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
  checkDataSourceDependenciesSchema,
  DataSourceSchema,
  deleteDataSourceSchema,
  getAllDataSourcesSchema,
  getDataSourceByNameSchema,
  getDataSourceSchema,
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
  server.get<FilterRoute>(
    '/dataSources',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getAllDataSourcesSchema,
    },
    listDataSources
  );

  server.get<DataSourceRoute>(
    '/dataSources/:dataSourceId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getDataSourceSchema,
    },
    getDataSourceById
  );

  server.get<DataSourceRoute>(
    '/dataSources/:dataSourceId/check-dependencies',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkDataSourceDependenciesSchema,
    },
    checkDataSourceDependencies
  );

  server.post<DataSourceRoute>(
    '/dataSources',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: DataSourceSchema,
    },
    createDataSource
  );

  server.delete<{
    Params: DataSourceParams;
  }>(
    '/dataSources/:dataSourceId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: deleteDataSourceSchema,
    },
    deleteDataSource
  );

  server.get<{ Params: { name: string } }>(
    '/dataSources/name/:name',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: getDataSourceByNameSchema,
    },
    getDataSourceByName
  );

  server.put<DataSourceRoute>(
    '/dataSources/:dataSourceId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: updateDataSourceSchema,
    },
    updateDataSource
  );
}

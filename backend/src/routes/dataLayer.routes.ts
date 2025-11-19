// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import {
  createDataLayer,
  deleteDataLayer,
  getDataLayerById,
  getDataLayerByName,
  listDataLayers,
  updateDataLayer,
  getDataLayerData,
  getDataLayerDataSSE,
} from '@controllers/dataLayer.controller.js';
import {
  createDataLayerSchema,
  deleteDataLayerSchema,
  getDataLayerByIdSchema,
  getDataLayerByNameSchema,
  listDataLayerSchema,
  updateDataLayerSchema,
} from '@schemas/dataLayer.schema.js';
import { getDataLayerDataSchema } from '@schemas/dataLayerData.schema.js';
import { FastifyInstance } from 'fastify';
import { DataLayerRoute } from '../types/dataLayer.types.js';
import { FilterRoute } from '../types/filter.type.js';
import { Roles } from '../types/roles.enum.js';

export async function dataLayerRoutes(server: FastifyInstance) {
  server.post<DataLayerRoute>(
    '/dataLayers',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: createDataLayerSchema,
    },
    createDataLayer
  );

  server.get<DataLayerRoute>(
    '/dataLayers/:dataLayerId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getDataLayerByIdSchema,
    },
    getDataLayerById
  );

  server.get<FilterRoute>(
    '/dataLayers',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: listDataLayerSchema,
    },
    listDataLayers
  );

  server.put<DataLayerRoute>(
    '/dataLayers/:dataLayerId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: updateDataLayerSchema,
    },
    updateDataLayer
  );

  server.delete<DataLayerRoute>(
    '/dataLayers/:dataLayerId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: deleteDataLayerSchema,
    },
    deleteDataLayer
  );

  server.get<{ Params: { name: string } }>(
    '/dataLayers/name/:name',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getDataLayerByNameSchema,
    },
    getDataLayerByName
  );

  server.get<DataLayerRoute>(
    '/dataLayers/:dataLayerId/updateLayer',
    {
      preHandler: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: getDataLayerDataSchema,
    },
    getDataLayerData
  );

  server.get<DataLayerRoute>(
    '/dataLayers/:dataLayerId/sseUpdateLayer',
    {
      // preHandler: [
      //   server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      // ],
      schema: getDataLayerDataSchema,
    },
    getDataLayerDataSSE
  );
}

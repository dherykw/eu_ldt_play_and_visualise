// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { FastifyInstance } from 'fastify';
import {
  createMapSchema,
  deleteMapSchema,
  exportMapDataSchema,
  exportMapImageSchema,
  getMapByIdSchema,
  getMapByNameSchema,
  listMapSchema,
  updateMapSchema,
  getInstanceFileSchema,
} from '@schemas/map.schema.js';
import {
  createMap,
  getMapById,
  updateMap,
  deleteMap,
  getMapByName,
  listMaps,
  exportMapImage,
  exportMapData,
  getInstanceFile,
} from '@controllers/map.controller.js';
import { FilterRoute } from '../types/filter.type.js';
import { MapRoute } from '../types/map.types.js';
import { Roles } from '../types/roles.enum.js';
import { ExportRoute } from '../types/export.type.js';

const bodyLimit = 2 * 1024 * 1024;

export async function mapRoutes(server: FastifyInstance) {
  server.post<MapRoute>(
    '/maps',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: createMapSchema,
      bodyLimit,
    },
    createMap
  );

  server.get<MapRoute>(
    '/maps/:mapId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getMapByIdSchema,
    },
    getMapById
  );

  server.get<FilterRoute>(
    '/maps',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: listMapSchema,
    },
    listMaps
  );

  server.put<MapRoute>(
    '/maps/:mapId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: updateMapSchema,
      bodyLimit,
    },
    updateMap
  );

  server.delete<MapRoute>(
    '/maps/:mapId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: deleteMapSchema,
    },
    deleteMap
  );

  server.get<{ Params: { name: string } }>(
    '/maps/name/:name',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getMapByNameSchema,
    },
    getMapByName
  );

  server.get<ExportRoute>(
    '/maps/:mapId/image',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: exportMapImageSchema,
    },
    exportMapImage
  );

  server.get<ExportRoute>(
    '/maps/:mapId/data',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: exportMapDataSchema,
    },
    exportMapData
  );

  server.get<{
    Params: { mapId: string; reportId: string; instanceId: string };
  }>(
    '/maps/:mapId/reports/:reportId/instances/:instanceId/file',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getInstanceFileSchema,
    },
    getInstanceFile
  );
}

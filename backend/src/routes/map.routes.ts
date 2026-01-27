// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import {
  checkMapDependencies,
  checkMapLayerDependencies,
  checkMapPlotDependencies,
  createMap,
  deleteMap,
  exportMapData,
  exportMapImage,
  getInstanceFile,
  getMapById,
  getMapByName,
  listMaps,
  updateMap,
} from '@controllers/map.controller.js';
import {
  checkMapDependenciesSchema,
  checkMapLayerDependenciesSchema,
  checkMapPlotDependenciesSchema,
  createMapSchema,
  deleteMapSchema,
  exportMapDataSchema,
  exportMapImageSchema,
  getInstanceFileSchema,
  getMapByIdSchema,
  getMapByNameSchema,
  listMapSchema,
  updateMapSchema,
} from '@schemas/map.schema.js';
import { FastifyInstance } from 'fastify';
import { ExportRoute } from '../types/export.type.js';
import { FilterRoute } from '../types/filter.type.js';
import { MapParams, MapRoute } from '../types/map.types.js';
import { Roles } from '../types/roles.enum.js';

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

  server.get<MapRoute>(
    '/maps/:mapId/check-dependencies',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkMapDependenciesSchema,
    },
    checkMapDependencies
  );

  server.get<{
    Params: MapParams;
  }>(
    '/maps/:mapId/check-layer-dependencies/:layerKey',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkMapLayerDependenciesSchema,
    },
    checkMapLayerDependencies
  );

  server.get<{
    Params: { mapId: string; plotId: string };
  }>(
    '/maps/:mapId/check-plot-dependencies/:plotId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkMapPlotDependenciesSchema,
    },
    checkMapPlotDependencies
  );
}

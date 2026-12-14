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
  publishMap,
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
  publishMapSchema,
  updateMapSchema,
} from '@schemas/map.schema.js';
import { FastifyInstance } from 'fastify';
import { ExportRoute } from '../types/export.type.js';
import { FilterRoute } from '../types/filter.type.js';
import { MapParams, MapRoute } from '../types/map.types.js';
import { Roles } from '../types/roles.enum.js';

export async function mapRoutes(server: FastifyInstance) {
  await mapResourceRoutes(server);
  await mapInstanceFileRoutes(server);
}

export async function mapResourceRoutes(server: FastifyInstance) {
  server.post<MapRoute>(
    '/maps',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: createMapSchema,
    },
    createMap
  );

  server.get<MapRoute>(
    '/maps/:mapId',
    {
      schema: getMapByIdSchema,
    },
    getMapById
  );

  server.get<FilterRoute>(
    '/maps',
    {
      schema: listMapSchema,
    },
    listMaps
  );

  server.put<MapRoute>(
    '/maps/:mapId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: updateMapSchema,
    },
    updateMap
  );

  server.delete<MapRoute>(
    '/maps/:mapId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: deleteMapSchema,
    },
    deleteMap
  );

  server.get<{ Params: { name: string } }>(
    '/maps/name/:name',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getMapByNameSchema,
    },
    getMapByName
  );

  server.get<ExportRoute>(
    '/maps/:mapId/image',
    { schema: exportMapImageSchema }, 
    exportMapImage
  );

  server.get<ExportRoute>(
    '/maps/:mapId/data',
    { schema: exportMapDataSchema},
    exportMapData
  );

  server.get<MapRoute>(
    '/maps/:mapId/check-dependencies',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkMapDependenciesSchema,
    },
    checkMapDependencies
  );

  server.get<{
    Params: MapParams;
  }>(
    '/maps/:mapId/check-layer-dependencies/:layerId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkMapLayerDependenciesSchema,
    },
    checkMapLayerDependencies
  );

  server.get<{
    Params: { mapId: string; plotId: string };
  }>(
    '/maps/:mapId/check-plot-dependencies/:plotId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkMapPlotDependenciesSchema,
    },
    checkMapPlotDependencies
  );

  server.post(
    '/maps/:mapId/publish',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: publishMapSchema,
    },
    publishMap
  );
}

export async function mapInstanceFileRoutes(server: FastifyInstance) {
  server.get<{
    Params: { mapId: string; reportId: string; instanceId: string };
  }>(
    '/maps/:mapId/reports/:reportId/instances/:instanceId/file',
    { schema: getInstanceFileSchema },
    getInstanceFile
  );
}

import { FastifyInstance } from 'fastify';
import {
  createMapSchema,
  deleteMapSchema,
  getMapByIdSchema,
  getMapByNameSchema,
  listMapSchema,
  updateMapSchema,
} from '@schemas/map.schema.js';
import {
  createMap,
  getMapById,
  updateMap,
  deleteMap,
  getMapByName,
  listMaps,
} from '@controllers/map.controller.js';
import { FilterRoute } from '../types/filter.type.js';
import { MapRoute } from '../types/map.types.js';
import { Roles } from '../types/roles.enum.js';

export async function mapRoutes(server: FastifyInstance) {
  server.post<MapRoute>(
    '/maps',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: createMapSchema,
      bodyLimit: 52428800,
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
      bodyLimit: 52428800,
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
}

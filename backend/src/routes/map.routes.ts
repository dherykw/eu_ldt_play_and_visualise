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

export async function mapRoutes(server: FastifyInstance) {
  server.post<MapRoute>(
    '/maps',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Admin'])],
      schema: createMapSchema,
    },
    createMap
  );

  server.get<MapRoute>(
    '/maps/:mapId',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Admin'])],
      schema: getMapByIdSchema,
    },
    getMapById
  );

  server.get<FilterRoute>(
    '/maps',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Admin'])],
      schema: listMapSchema,
    },
    listMaps
  );

  server.put<MapRoute>(
    '/maps/:mapId',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Admin'])],
      schema: updateMapSchema,
    },
    updateMap
  );

  server.delete<MapRoute>(
    '/maps/:mapId',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Admin'])],
      schema: deleteMapSchema,
    },
    deleteMap
  );

  server.get<{ Params: { name: string } }>(
    '/maps/name/:name',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Admin'])],
      schema: getMapByNameSchema,
    },
    getMapByName
  );
}

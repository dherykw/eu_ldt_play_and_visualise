import {
  createDataLayer,
  getDataLayerById,
  listDataLayers,
} from '@controllers/dataLayer.controller';
import {
  createDataLayerSchema,
  getDataLayerByIdSchema,
  listDataLayerSchema,
} from '@schemas/dataLayer.schema';
import { FastifyInstance } from 'fastify';
import { DataLayerRoute } from '../types/dataLayer.types';
import { FilterRoute } from '../types/filter.type';

export async function dataLayerRoutes(server: FastifyInstance) {
  server.post<DataLayerRoute>(
    '/dataLayers',
    {
      preHandler: [server.authorizeRoles(['Technician'])],
      schema: createDataLayerSchema,
    },
    createDataLayer
  );

  server.get<DataLayerRoute>(
    '/dataLayers/:dataLayerId',
    {
      preHandler: [server.authorizeRoles(['Technician'])],
      schema: getDataLayerByIdSchema,
    },
    getDataLayerById
  );

  server.get<FilterRoute>(
    '/dataLayers',
    {
      schema: listDataLayerSchema,
    },
    listDataLayers
  );
}

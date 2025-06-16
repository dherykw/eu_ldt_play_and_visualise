import {
  createDataLayer,
  getDataLayerById,
} from '@controllers/dataLayer.controller';
import {
  createDataLayerSchema,
  getDataLayerByIdSchema,
} from '@schemas/dataLayer.schema';
import { FastifyInstance } from 'fastify';
import { DataLayerRoute } from '../types/dataLayer.types';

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
}

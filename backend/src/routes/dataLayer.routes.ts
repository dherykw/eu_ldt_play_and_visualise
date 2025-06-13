import { createDataLayer } from '@controllers/dataLayer.controller';
import { createDataLayerSchema } from '@schemas/dataLayer.schema';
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
}

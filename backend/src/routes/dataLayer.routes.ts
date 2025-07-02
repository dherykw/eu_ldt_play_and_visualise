import {
  createDataLayer,
  deleteDataLayer,
  getDataLayerById,
  listDataLayers,
  updateDataLayer,
} from '@controllers/dataLayer.controller.js';
import {
  createDataLayerSchema,
  deleteDataLayerSchema,
  getDataLayerByIdSchema,
  listDataLayerSchema,
  updateDataLayerSchema,
} from '@schemas/dataLayer.schema.js';
import { FastifyInstance } from 'fastify';
import { DataLayerRoute } from '../types/dataLayer.types.js';
import { FilterRoute } from '../types/filter.type.js';

export async function dataLayerRoutes(server: FastifyInstance) {
  server.post<DataLayerRoute>(
    '/dataLayers',
    {
      // preHandler: [server.authorizeRoles(['Technician'])],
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

  server.put<DataLayerRoute>(
    '/dataLayers/:dataLayerId',
    {
      preHandler: [server.authorizeRoles(['Technician'])],
      schema: updateDataLayerSchema,
    },
    updateDataLayer
  );

  server.delete<DataLayerRoute>(
    '/dataLayers/:dataLayerId',
    {
      preHandler: [server.authorizeRoles(['Technician'])],
      schema: deleteDataLayerSchema,
    },
    deleteDataLayer
  );
}

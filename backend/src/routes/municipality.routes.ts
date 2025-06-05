import {
  deleteMunicipalityById,
  getAllMunicipalities,
  getMunicipalityById,
  insertMunicipality,
} from '@controllers/municipality.controller.js';
import { MunicipalitySchema } from '@schemas/municipality/municipality.schema.js';
import { FastifyInstance } from 'fastify';
import { MunicipalityRoute } from '../types/municipality.types';

export async function municipalitiesRoutes(server: FastifyInstance) {
  server.post<MunicipalityRoute>(
    '/municipalities',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: MunicipalitySchema,
    },
    insertMunicipality
  );

  server.get(
    '/municipalities',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
    },
    getAllMunicipalities
  );

  server.get<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' },
          },
        },
      },
    },
    getMunicipalityById
  );

  server.delete<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' },
          },
        },
      },
    },
    deleteMunicipalityById
  );
}

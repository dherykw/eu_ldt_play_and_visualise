import {
  deleteMunicipalityById,
  getAllMunicipalities,
  getMunicipalityById,
  insertMunicipality,
} from '@controllers/municipality.controller.js';
import { MunicipalitySchema } from '@schemas/municipality/municipality.schema.js';
import { FastifyInstance } from 'fastify';

export async function municipalitiesRoutes(server: FastifyInstance) {
  server.post(
    '/municipalities',
    { schema: MunicipalitySchema },
    insertMunicipality
  );

  server.get('/municipalities', getAllMunicipalities);

  server.get(
    '/municipalities/:id',
    {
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

  server.delete(
    '/municipalities/:id',
    {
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

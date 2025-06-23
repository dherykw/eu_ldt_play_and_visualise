import {
  deleteMunicipalityById,
  getAllMunicipalities,
  getMunicipalityById,
  getMunicipalityByName,
  insertMunicipality,
  updateMunicipalityById,
} from '@controllers/municipality.controller.js';
import { FastifyInstance } from 'fastify';
import {
  deleteMunicipalitySchema,
  getAllMunicipalitiesSchema,
  getMunicipalityByNameSchema,
  getMunicipalitySchema,
  municipalitySchema,
  updateMunicipalitySchema,
} from '../schemas/municipality/municipality.schema.js';
import { FilterRoute } from '../types/filter.type';
import { MunicipalityRoute } from '../types/municipality.types';

export async function municipalitiesRoutes(server: FastifyInstance) {
  server.post<MunicipalityRoute>(
    '/municipalities',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: municipalitySchema,
    },
    insertMunicipality
  );

  server.get<FilterRoute>(
    '/municipalities',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: getAllMunicipalitiesSchema,
    },
    getAllMunicipalities
  );

  server.get<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: getMunicipalitySchema,
    },
    getMunicipalityById
  );

  server.delete<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: deleteMunicipalitySchema,
    },
    deleteMunicipalityById
  );

  server.put<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: updateMunicipalitySchema,
    },
    updateMunicipalityById
  );

  server.get<{ Params: { name: string } }>(
    '/municipalities/municipalityName/:name',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: getMunicipalityByNameSchema,
    },
    getMunicipalityByName
  );
}

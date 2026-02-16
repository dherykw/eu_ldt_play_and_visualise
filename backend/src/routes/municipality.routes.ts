// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import {
  checkMunicipalityDependencies,
  deleteMunicipalityById,
  getAllMunicipalities,
  getMunicipalityById,
  getMunicipalityByName,
  insertMunicipality,
  updateMunicipalityById,
} from '@controllers/municipality.controller.js';
import { FastifyInstance } from 'fastify';
import {
  checkMunicipalityDependenciesSchema,
  deleteMunicipalitySchema,
  getAllMunicipalitiesSchema,
  getMunicipalityByNameSchema,
  getMunicipalitySchema,
  municipalitySchema,
  updateMunicipalitySchema,
} from '../schemas/municipality.schema.js';
import { FilterRoute } from '../types/filter.type';
import { MunicipalityRoute } from '../types/municipality.types';
import { Roles } from '../types/roles.enum.js';

export async function municipalitiesRoutes(server: FastifyInstance) {
  server.post<MunicipalityRoute>(
    '/municipalities',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: municipalitySchema,
    },
    insertMunicipality
  );

  server.get<FilterRoute>(
    '/municipalities',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getAllMunicipalitiesSchema,
    },
    getAllMunicipalities
  );

  server.get<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getMunicipalitySchema,
    },
    getMunicipalityById
  );

  server.delete<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: deleteMunicipalitySchema,
    },
    deleteMunicipalityById
  );

  server.put<MunicipalityRoute>(
    '/municipalities/:id',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: updateMunicipalitySchema,
    },
    updateMunicipalityById
  );

  server.get<{ Params: { name: string } }>(
    '/municipalities/name/:name',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN])],
      schema: getMunicipalityByNameSchema,
    },
    getMunicipalityByName
  );

  server.get<MunicipalityRoute>(
    '/municipalities/:id/check-dependencies',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkMunicipalityDependenciesSchema,
    },
    checkMunicipalityDependencies
  );
}

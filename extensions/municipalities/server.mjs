// SPDX-License-Identifier: EUPL-1.2
/*
 * Route registration extracted from PV-1.0.0, backend/src/routes/municipality.routes.ts.
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 */
export const id = 'municipalities';
export const version = __PV_MODULE_VERSION__;

export async function register(server, host) {
  const { schemas, handlers, roles } = host.municipalities;
  const admin = [roles.ADMIN];
  const readers = [roles.ADMIN, roles.TECHNICIAN];
  const add = (method, url, allowed, schema, handler) => server.route({
    method, url, schema, preValidation: [server.authorizeRoles(allowed)], handler,
  });
  add('POST', '/municipalities', admin, schemas.municipalitySchema, handlers.insertMunicipality);
  add('GET', '/municipalities', readers, schemas.getAllMunicipalitiesSchema, handlers.getAllMunicipalities);
  add('GET', '/municipalities/:id', readers, schemas.getMunicipalitySchema, handlers.getMunicipalityById);
  add('DELETE', '/municipalities/:id', admin, schemas.deleteMunicipalitySchema, handlers.deleteMunicipalityById);
  add('PUT', '/municipalities/:id', admin, schemas.updateMunicipalitySchema, handlers.updateMunicipalityById);
  add('GET', '/municipalities/name/:name', admin, schemas.getMunicipalityByNameSchema, handlers.getMunicipalityByName);
  add('GET', '/municipalities/:id/check-dependencies', readers, schemas.checkMunicipalityDependenciesSchema, handlers.checkMunicipalityDependencies);
}

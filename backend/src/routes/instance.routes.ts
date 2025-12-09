// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyInstance } from 'fastify';
import {
  listInstanceSchema,
  getInstanceFileSchema,
} from '@schemas/instance.schema.js';
import { FilterRoute } from '../types/filter.type.js';
import { Roles } from '../types/roles.enum.js';
import {
  listInstances,
  getInstanceFile,
} from '@controllers/instance.controller.js';

export async function instanceRoutes(server: FastifyInstance) {
  server.get<FilterRoute>(
    '/instances',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: listInstanceSchema,
    },
    listInstances
  );

  server.get<{ Params: { instanceId: string } }>(
    '/instances/:instanceId/file',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getInstanceFileSchema,
    },
    getInstanceFile
  );
}

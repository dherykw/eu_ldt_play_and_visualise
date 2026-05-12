// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyInstance } from 'fastify';
import { listInstanceSchema } from '@schemas/instance.schema.js';
import { FilterRoute } from '../types/filter.type.js';
import { listInstances } from '@controllers/instance.controller.js';

export async function instanceRoutes(server: FastifyInstance) {
  server.get<FilterRoute>(
    '/instances',
    { schema: listInstanceSchema },
    listInstances
  );
}

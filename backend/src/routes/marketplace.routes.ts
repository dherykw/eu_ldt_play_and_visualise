// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { getPublishCategories } from '@controllers/marketplace.controller.js';
import { getPublishCategoriesSchema } from '@schemas/marketplace.schema.js';
import { FastifyInstance } from 'fastify';
import { Roles } from '../types/roles.enum.js';

export async function marketplaceRoutes(server: FastifyInstance) {
  server.get(
    '/marketplace/categories',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getPublishCategoriesSchema,
    },
    getPublishCategories
  );
}

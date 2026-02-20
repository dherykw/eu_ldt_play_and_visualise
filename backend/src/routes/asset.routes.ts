// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import { getAssetById, listAssets } from '@controllers/asset.controller.js';
import { getAllAssetsSchema, getAssetSchema } from '@schemas/asset.schema.js';
import { FastifyInstance } from 'fastify';
import { AssetRoute } from '../types/asset.type.js';
import { FilterRoute } from '../types/filter.type.js';
import { Roles } from '../types/roles.enum.js';

export async function assetsRoutes(server: FastifyInstance) {
  server.get<FilterRoute>(
    '/assets',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getAllAssetsSchema,
    },
    listAssets
  );

  server.get<AssetRoute>(
    '/assets/:id',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getAssetSchema,
    },
    getAssetById
  );
}

import { getAssetById, listAssets } from '@controllers/asset.controller.js';
import { getAllAssetsSchema, getAssetSchema } from '@schemas/asset.schema.js';
import { FastifyInstance } from 'fastify';
import { AssetRoute } from '../types/asset.type.js';
import { FilterRoute } from '../types/filter.type.js';

export async function assetsRoutes(server: FastifyInstance) {
  server.get<FilterRoute>(
    '/assets',
    {
      schema: getAllAssetsSchema,
    },
    listAssets
  );

  server.get<AssetRoute>(
    '/assets/:id',
    {
      schema: getAssetSchema,
    },
    getAssetById
  );
}

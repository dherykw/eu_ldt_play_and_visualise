import { getAssetById, listAssets } from '@controllers/asset.controller';
import { FastifyInstance } from 'fastify';
import { getAllAssetsSchema, getAssetSchema } from '@schemas/asset.schema';
import { FilterRoute } from '../types/filter.type';
import { AssetRoute } from '../types/asset.type';

export async function assetsRoutes(server: FastifyInstance) {
  server.get<FilterRoute>(
    '/assets',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: getAllAssetsSchema,
    },
    listAssets
  );

  server.get<AssetRoute>(
    '/assets/:id',
    {
      preHandler: [server.authorizeRoles(['Admin'])],
      schema: getAssetSchema,
    },
    getAssetById
  );
}

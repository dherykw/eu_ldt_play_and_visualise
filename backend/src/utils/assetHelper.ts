import { getAssetByDataId } from '@services/asset.service.js';
import {
  ActionType,
  AssetBody,
  AssetChangeType,
  AssetLineageType,
  AssetsType,
  RelationConfig,
} from '../types/asset.type.js';
import { extractPrimitiveValues } from './processJson.js';

export async function buildAssetLineage(
  entity: any,
  relationConfigs: RelationConfig[] = []
): Promise<AssetLineageType[]> {
  const lineageResults = await Promise.all(
    relationConfigs.flatMap((config) => {
      const { relationName, relationType } = config;

      const relatedEntities = entity[relationName] ?? [];

      return relatedEntities.map(async (data: { id: string }) => {
        const asset = await getAssetByDataId(data.id);
        return asset
          ? {
              asset_id: asset.dataValues.id,
              relation: relationType,
              timestap: new Date(),
            }
          : null;
      });
    })
  );

  return lineageResults.filter((x): x is AssetLineageType => x !== null);
}

export const createAssetHandler = async (
  body: any,
  relationConfigs: RelationConfig[],
  userId: string,
  entity: any,
  dataId: string,
  typeS: AssetsType
): Promise<AssetBody> => {
  try {
    if (!body || !relationConfigs || !userId) {
      throw new Error('Invalid input parameters');
    }

    const fields = extractPrimitiveValues(body);

    const assetChange: AssetChangeType = {
      user_id: userId,
      action: ActionType.CREATE,
      fields,
    };

    const lineages: AssetLineageType[] = await buildAssetLineage(
      entity,
      relationConfigs
    );

    const assetBody: AssetBody = {
      name: body.name,
      type: typeS,
      owner: userId,
      data_id: dataId,
      lineage: lineages,
      change: assetChange,
    };

    return assetBody;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
};

import { getAssetByDataId } from '@services/asset.service.js';
import { updateAsset } from '../controllers/asset.controller.js';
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
              asset_id: asset.dataValues.id, // <- ESTE ES EL ID DEL ASSET, NO EL data.id
              relation: relationType,
              timestap: new Date(),
            }
          : null;
      });
    })
  );

  return lineageResults.filter((x): x is AssetLineageType => x !== null);
}

const buildAssetChange = (
  userId: string,
  action: ActionType,
  body?: any
): AssetChangeType => {
  const assetChange: AssetChangeType = {
    user_id: userId,
    action,
  };

  if (body && action !== ActionType.DELETE) {
    assetChange.fields = extractPrimitiveValues(body);
  }

  return assetChange;
};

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

    const assetChange = buildAssetChange(userId, ActionType.CREATE, body);
    const lineages = await buildAssetLineage(entity, relationConfigs);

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

export const updateAssetHandler = async (
  body: any,
  dataId: string,
  userId: string,
  entity: any,
  relationConfigs: RelationConfig[],
  transaction?: any
): Promise<void> => {
  try {
    if (!body || !dataId || !userId) {
      throw new Error('Invalid input parameters');
    }

    const asset = await getAssetByDataId(dataId);

    if (!asset) {
      throw new Error('Asset not found');
    }

    const assetChange = buildAssetChange(userId, ActionType.UPDATE, body);
    const assetLineage = await buildAssetLineage(entity, relationConfigs);

    await updateAsset(
      asset.dataValues.id,
      assetChange,
      assetLineage,
      transaction
    );
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
};

export const deleteAssetHandler = async (
  dataId: string,
  userId: string,
  transaction?: any
): Promise<void> => {
  try {
    if (!dataId || !userId) {
      throw new Error('Invalid input parameters');
    }

    const asset = await getAssetByDataId(dataId);

    if (!asset) {
      throw new Error('Asset not found');
    }

    const assetChange = buildAssetChange(userId, ActionType.DELETE);
    const assetLineage: AssetLineageType[] = [];

    await updateAsset(
      asset.dataValues.id,
      assetChange,
      assetLineage,
      transaction
    );
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
};

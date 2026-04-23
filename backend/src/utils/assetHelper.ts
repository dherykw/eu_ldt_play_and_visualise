// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { validate as isValidUUID } from 'uuid';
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

      const relatedValue = entity[relationName];

      if (!relatedValue) {
        return [];
      }

      // If it is a string (direct ID),it creates an array with one element.
      if (typeof relatedValue === 'string') {
        return [
          (async () => {
            const asset = await getAssetByDataId(relatedValue);
            return asset
              ? ({
                  asset_id: asset.dataValues.id,
                  relation: relationType,
                  timestap: new Date(),
                } as AssetLineageType)
              : null;
          })(),
        ];
      }

      // If it's an array, just use the original code
      if (Array.isArray(relatedValue)) {
        return relatedValue.map(async (data: { id: string }) => {
          const asset = await getAssetByDataId(data.id);
          return asset
            ? ({
                asset_id: asset.dataValues.id,
                relation: relationType,
                timestap: new Date(),
              } as AssetLineageType)
            : null;
        });
      }

      // Unic object with id
      if (relatedValue && typeof relatedValue === 'object' && relatedValue.id) {
        return [
          (async () => {
            const asset = await getAssetByDataId(relatedValue.id);
            return asset
              ? ({
                  asset_id: asset.dataValues.id,
                  relation: relationType,
                  timestap: new Date(),
                } as AssetLineageType)
              : null;
          })(),
        ];
      }

      return [];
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
    if (!isValidUUID(userId)) {
      throw new Error('UserId is required');
    }
    if (!body || !relationConfigs) {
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
  relationConfigs: RelationConfig[]
): Promise<{
  assetId: string;
  assetChange: AssetChangeType;
  assetLineage: AssetLineageType[];
  name?: string;
}> => {
  try {
    if (!isValidUUID(userId)) {
      throw new Error('UserId is required');
    }
    if (!body || !dataId) {
      throw new Error('Invalid input parameters');
    }

    const asset = await getAssetByDataId(dataId);

    if (!asset) {
      throw new Error('Asset not found');
    }

    const assetChange = buildAssetChange(userId, ActionType.UPDATE, body);
    const assetLineage = await buildAssetLineage(entity, relationConfigs);

    const result: {
      assetId: string;
      assetChange: AssetChangeType;
      assetLineage: AssetLineageType[];
      name?: string;
    } = {
      assetId: asset.dataValues.id,
      assetChange,
      assetLineage,
    };

    // Include name only if it changed
    if (body.name && body.name !== asset.dataValues.name) {
      result.name = body.name;
    }

    return result;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
};

export const deleteAssetHandler = async (
  dataId: string,
  userId: string,
  entity: any,
  relationConfigs: RelationConfig[]
): Promise<{
  assetId: string;
  assetChange: AssetChangeType;
  assetLineage: AssetLineageType[];
}> => {
  try {
    if (!isValidUUID(userId)) {
      throw new Error('UserId is required');
    }
    if (!dataId) {
      throw new Error('Invalid input parameters');
    }

    const asset = await getAssetByDataId(dataId);

    if (!asset) {
      throw new Error('Asset not found');
    }

    const assetChange = buildAssetChange(userId, ActionType.DELETE);
    const assetLineage = await buildAssetLineage(entity, relationConfigs);

    return {
      assetId: asset.dataValues.id,
      assetChange,
      assetLineage,
    };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
};

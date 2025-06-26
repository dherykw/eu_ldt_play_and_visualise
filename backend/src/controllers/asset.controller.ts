import {
  addChange,
  addLineage,
  deleteLineage,
  getAssetByDataId,
  getAssetByIdService,
  insertAsset,
  listAssetsService,
  updateAssetService,
} from '@services/asset.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import {
  ActionType,
  AssetBody,
  AssetChangeType,
  AssetLineageType,
  AssetParams,
  RelationType,
} from '../types/asset.type.js';
import { FilterParams, FilterRoute } from '../types/filter.type.js';

function validateAssetBody(body: AssetBody): boolean {
  if (!body?.name || !body?.owner || !body?.type) {
    return false;
  }

  const lineageIsValid =
    Array.isArray(body.lineage) &&
    body.lineage.every(
      (item) =>
        item.asset_id && Object.values(RelationType).includes(item.relation)
    );

  const changeIsValid =
    body.change && Object.values(ActionType).includes(body.change.action);

  return lineageIsValid && changeIsValid;
}

export const createAsset = async (
  body: AssetBody,
  transaction: any
): Promise<void> => {
  try {
    if (!validateAssetBody(body)) {
      throw new Error('Mandatory information for assets is missing');
    }

    await insertAsset(body, transaction);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
};

export const updateAsset = async (
  id: string,
  assetChange: AssetChangeType,
  lineage: AssetLineageType[],
  transaction: any
): Promise<void> => {
  try {
    if (!id) {
      throw new Error('Asset id is required');
    }

    const asset = await getAssetByIdService(id);

    if (!asset) {
      throw new Error('Asset not found');
    }

    const oldLineages = asset.dataValues.lineage || [];
    const newLineage = await Promise.all(
      lineage.map(async (data) => {
        const assetRelation = await getAssetByDataId(data.asset_id);
        return assetRelation?.dataValues.id ?? null;
      })
    );
    const oldLineage = oldLineages.map((data) => data.dataValues.asset_id);

    await Promise.all(
      lineage.map(async (data) => {
        const assetLineage = await getAssetByDataId(data.asset_id);

        if (!assetLineage) {
          throw new Error('Asset lineage not found');
        }

        if (!oldLineage.includes(assetLineage.dataValues.id)) {
          const newItem: AssetLineageType = {
            asset_id: assetLineage.dataValues.id,
            relation: data.relation,
          };
          await addLineage(asset.dataValues.id, newItem, transaction);
        }
      })
    );

    await Promise.all(
      oldLineages.map(async (data) => {
        if (!newLineage.includes(data.dataValues.asset_id)) {
          await deleteLineage(data.dataValues.asset_id, transaction);
        }
      })
    );

    await addChange(asset.dataValues.id, assetChange, transaction);

    await updateAssetService(id, assetChange.action, transaction);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
};

export const listAssets = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    let filters: FilterParams[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch (error) {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Invalid filters format',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const responses = await listAssetsService(filters);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(responses);
    // .send(sanitizeResponse(responses)); // Removed because "Maximum call stack size exceeded" error
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error listing assets',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

function createResponse(asset: any) {
  const assetValue = asset.dataValues;
  const lineage: AssetLineageType[] = [];
  const changes: AssetChangeType[] = [];

  assetValue.AssetLineages?.forEach((data: AssetLineageType) => {
    lineage.push({
      timestap: data.timestap,
      asset_id: data.asset_id,
      relation: data.relation,
    });
  });

  assetValue.AssetChanges?.forEach((data: any) => {
    const listFields: any[] = [];
    data.AssetFields?.forEach((field: any) => {
      listFields.push(field.name);
    });
    changes.push({
      timestap: data.timestap,
      user_id: data.user_id,
      action: data.action,
      fields: listFields,
    });
  });

  const assetBody = {
    id: assetValue.id,
    name: assetValue.name,
    type: assetValue.type,
    owner: assetValue.owner,
    created_at: assetValue.created_at,
    last_modified: assetValue.last_modified,
    deleted: assetValue.deleted,
    lineage,
    changes,
  };

  return assetBody;
}

export const getAssetById = async (
  req: FastifyRequest<{ Params: AssetParams }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'ID is required',
      });
    }

    const asset = await getAssetByIdService(id);

    if (!asset) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Asset not found',
      });
    }

    const response = createResponse(asset);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching asset',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

import {
  addChange,
  addLineage,
  deleteLineage,
  getAssetByDataId,
  getAssetByIdService,
  insertAsset,
  listAssetsService,
  updateAssetService,
} from '@services/asset.service';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import {
  ActionType,
  AssetBody,
  AssetChangeType,
  AssetLineageType,
  AssetParams,
  RelationType,
} from '../types/asset.type';
import { FilterRoute, FilterParams } from '../types/filter.type';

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
    Array.isArray(body.change) &&
    body.change.every(
      (item) => item.user_id && Object.values(ActionType).includes(item.action)
    );

  return lineageIsValid && changeIsValid;
}

export const createAsset = async (
  body: AssetBody,
  transaction: any
): Promise<void> => {
  if (!validateAssetBody(body)) {
    throw new Error('Mandatory information for assets is missing');
  }

  insertAsset(body, transaction);
};

export const updateAsset = async (
  id: string,
  assetChange: AssetChangeType,
  lineage: AssetLineageType[],
  transaction: any
): Promise<void> => {
  const asset = await getAssetByDataId(id);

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

  lineage.forEach(async (data) => {
    const assetLineage = await getAssetByDataId(data.asset_id);

    if (!assetLineage) {
      throw new Error('Asset not found');
    }
    if (!oldLineage.includes(assetLineage.dataValues.id)) {
      const newItem: AssetLineageType = {
        asset_id: assetLineage.dataValues.id,
        relation: data.relation,
      };
      addLineage(asset.dataValues.id, newItem, transaction);
    }
  });

  oldLineages.forEach(async (data) => {
    if (!newLineage.includes(data.dataValues.asset_id)) {
      deleteLineage(data.dataValues.asset_id, transaction);
    }
  });

  addChange(asset.dataValues.id, assetChange, transaction);

  updateAssetService(id, transaction);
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
  const change: AssetChangeType[] = [];

  assetValue.lineage.forEach((data: AssetLineageType) => {
    lineage.push({
      timestap: data.timestap,
      asset_id: data.asset_id,
      relation: data.relation,
    });
  });

  assetValue.changes.forEach((data: AssetChangeType) => {
    change.push({
      timestap: data.timestap,
      user_id: data.user_id,
      action: data.action,
      fields: data.fields,
    });
  });

  const assetBody = {
    id: assetValue.id,
    name: assetValue.name,
    type: assetValue.type,
    owner: assetValue.owner,
    create_at: assetValue.create_at,
    last_modified: assetValue.last_modified,
    deleted: assetValue.deleted,
    lineage,
    change,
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
        error: 'Municipality not found',
      });
    }

    const response = createResponse(asset);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error) {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching municipality',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import {
  getAssetByIdService,
  insertAsset,
  listAssetsService,
} from '@services/asset.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { Asset } from '../models/asset.model.js';
import {
  ActionType,
  AssetBody,
  AssetChangeType,
  AssetLineageType,
  AssetParams,
  RelationType,
} from '../types/asset.type.js';
import { FilterRoute } from '../types/filter.type.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const FILE = 'asset.controller.ts';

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

export const listAssets = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listAssets';
  try {
    let filters;
    try {
      filters = getFilters(req.query.filters, Asset);
    } catch {
      req.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error listing assets',
        details: FILTERS_ERROR_MESSAGE,
      });
    }

    const responses = await listAssetsService(filters);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error listing assets',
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
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getAssetById';
  try {
    const { id } = req.params;

    if (!id) {
      req.raw.context!.errorMessage = 'ID is required';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching asset',
        details: 'ID is required',
      });
    }

    const asset = await getAssetByIdService(id);

    if (!asset) {
      req.raw.context!.errorMessage = 'Asset not found';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Error fetching asset',
        details: 'Asset not found',
      });
    }

    const response = createResponse(asset);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching asset',
    });
  }
};

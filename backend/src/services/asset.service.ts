// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import { Op, literal } from 'sequelize';
import { currentMunicipalScope } from '../tenancy/context.js';
import { municipalIdsQuery, withMunicipalScope } from '../tenancy/predicates.js';
import { Asset } from '@models/asset.model.js';
import { AssetChange } from '@models/assetChange.model.js';
import { AssetField } from '@models/assetField.model.js';
import { AssetLineage } from '@models/assetLineage.model.js';
import {
  ActionType,
  AssetBody,
  AssetChangeType,
  AssetLineageType,
  AssetWithAssociations,
} from '../types/asset.type.js';
import { toAssetsListResponse } from '../utils/assets.mapper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';

export async function insertAsset(
  body: AssetBody,
  transaction: any
): Promise<void> {
  const asset = await Asset.create(
    {
      id: body.id,
      name: body.name,
      type: body.type,
      owner: body.owner,
      ...(['DataSource', 'DataLayer'].includes(body.type) && {
        municipality_id: currentMunicipalScope()?.municipalityIds[0] ?? null,
      }),
    },
    {
      transaction,
    }
  );

  const assetChange = await AssetChange.create(
    {
      user_id: body.change.user_id,
      action: body.change.action,
      main_asset_id: asset.dataValues.id,
    },
    {
      transaction,
    }
  );

  await Promise.all(
    (body.change.fields ?? []).map((field) =>
      AssetField.create(
        {
          name: field,
          asset_change_id: assetChange.dataValues.id,
        },
        { transaction }
      )
    )
  );

  await Promise.all(
    body.lineage.map((data) =>
      AssetLineage.create(
        {
          asset_id: data.asset_id,
          relation: data.relation,
          main_asset_id: asset.dataValues.id,
        },
        { transaction }
      )
    )
  );
}

export async function addLineage(
  id: string,
  lineage: AssetLineageType,
  transaction: any
) {
  await AssetLineage.create(
    {
      asset_id: lineage.asset_id,
      relation: lineage.relation,
      main_asset_id: id,
    },
    {
      transaction,
    }
  );
}

export async function addChange(
  id: string,
  change: AssetChangeType,
  transaction: any
) {
  const assetChange = await AssetChange.create(
    {
      user_id: change.user_id,
      action: change.action,
      main_asset_id: id,
    },
    {
      transaction,
    }
  );

  await Promise.all(
    (change.fields ?? []).map((field) =>
      AssetField.create(
        {
          name: field,
          asset_change_id: assetChange.dataValues.id,
        },
        { transaction }
      )
    )
  );
}

export async function updateAssetService(
  id: string,
  changeAction: ActionType,
  transaction: any,
  name?: string
): Promise<boolean> {
  const oldAsset = await Asset.findByPk(id);

  if (!oldAsset) {
    return false;
  }
  oldAsset.setDataValue('last_modified', new Date());
  if (changeAction === ActionType.DELETE) {
    oldAsset.setDataValue('deleted', true);
  }
  if (name !== undefined) {
    oldAsset.setDataValue('name', name);
  }
  await oldAsset.save({ transaction });

  return true;
}

export async function getAssetByDataId(id: string): Promise<Asset | null> {
  const asset = await Asset.findOne({
    where: { id, }, include: [{ model: AssetChange }, { model: AssetLineage }],
  });

  return asset;
}

export async function deleteLineage(
  id: string,
  transaction: any
): Promise<boolean> {
  const lineage = await AssetLineage.findByPk(id);

  if (!lineage) {
    return false;
  }

  await lineage.destroy({ transaction });

  return true;
}

export async function removeParentLineage(
  parentDataId: string,
  childAssetId: string,
  relationType: string,
  transaction: any
): Promise<void> {
  const parentAsset = (await getAssetByDataId(
    parentDataId
  )) as AssetWithAssociations;
  if (parentAsset) {
    const lineageToDelete = parentAsset.dataValues.AssetLineages?.find(
      (lineage: any) =>
        lineage.asset_id === childAssetId && lineage.relation === relationType
    );
    if (lineageToDelete) {
      const lineageId =
        typeof lineageToDelete === 'object' && 'id' in lineageToDelete
          ? (lineageToDelete as any).id
          : null;
      if (lineageId) {
        await AssetLineage.destroy({ where: { id: lineageId }, transaction });
      }
    }
  }
}

function visibleLineage() {
  const scope = currentMunicipalScope();
  return scope ? {
    model: AssetLineage,
    required: false,
    where: { asset_id: { [Op.in]: literal(`(${municipalIdsQuery('asset', scope)})`) } },
  } : { model: AssetLineage };
}

export async function listAssetsService(params: any) {
  const filter = buildQuery(params, Asset);
  const assets = await Asset.findAll({
    where: withMunicipalScope('asset', filter),
    include: [{ model: AssetChange }, visibleLineage()],
    order: [['last_modified', 'DESC']],
  });
  return toAssetsListResponse(assets);
}

export async function getAssetByIdService(id: string): Promise<Asset | null> {
  const asset = await Asset.findByPk(id, {
    include: [
      {
        model: AssetChange,
        include: [
          {
            model: AssetField,
          },
        ],
      },
      visibleLineage(),
    ],
    order: [[AssetChange, 'created_at', 'ASC']],
  });
  return asset;
}

export async function updateAssetWithLineage(
  id: string,
  assetChange: AssetChangeType,
  lineage: AssetLineageType[],
  transaction: any,
  name?: string
): Promise<void> {
  try {
    if (!id) {
      throw new Error('Asset id is required');
    }

    const asset = (await getAssetByIdService(id)) as AssetWithAssociations;

    if (!asset) {
      throw new Error('Asset not found');
    }

    const oldLineages = asset.dataValues.AssetLineages ?? [];
    const newLineageIds = new Set(lineage.map((data) => data.asset_id));
    const oldLineageIds = new Set(
      oldLineages.map((data: any) => data.dataValues.asset_id)
    );

    await Promise.all(
      lineage.map(async (data) => {
        if (!oldLineageIds.has(data.asset_id)) {
          await addLineage(id, data, transaction);
        }
      })
    );

    await Promise.all(
      oldLineages.map(async (data: any) => {
        if (!newLineageIds.has(data.dataValues.asset_id)) {
          await deleteLineage(data.dataValues.id, transaction);
        }
      })
    );

    await addChange(id, assetChange, transaction);

    await updateAssetService(id, assetChange.action, transaction, name);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Unknown error');
  }
}

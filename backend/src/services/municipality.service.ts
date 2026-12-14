// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Victor J. Ruiperez
 */
import { currentMunicipalScope } from '../tenancy/context.js';
import { Municipality } from '@models/municipality.model.js';
import { col, fn, Op, where } from 'sequelize';
import type { Transaction } from 'sequelize';
import { assertMunicipalityMember, grantMunicipality, municipalityMembershipEnabled } from './municipality-membership.service.js';
import { AssetsType, RelationConfig } from '../types/asset.type.js';
import { SelectResponse } from '../types/filter.type.js';
import { MunicipalityBody } from '../types/municipality.types.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toSelectResponse } from '../utils/response.mapper.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import {
  analyzeMunicipalitiesDependencies,
  cascadeDeleteMunicipality,
} from './deleteDependencies/deleteMunicipality.service.js';

export async function findMunicipalityByNameService(
  name: string,
  municipalityIds?: string[],
): Promise<Municipality | null> {
  if (!name) {
    throw new Error('Name is required');
  }

  municipalityIds = municipalityIds && (currentMunicipalScope()?.municipalityIds ?? municipalityIds);
  const nameFilter = where(fn('unaccent', col('name')), { [Op.iLike]: fn('unaccent', name) });
  const municipality = await Municipality.findOne({
    where: municipalityIds
      ? { [Op.and]: [nameFilter, { id: { [Op.in]: municipalityIds } }] }
      : nameFilter,
  });

  return municipality;
}

export async function insertMunicipalityBBDD(
  request: MunicipalityBody,
  userId: string
): Promise<Municipality> {
  const transaction = await Municipality.sequelize!.transaction();

  try {
    const findMunicipalityByName = await findMunicipalityByNameService(
      request.name
    );
    if (findMunicipalityByName) {
      throw new Error('Municipality name already exists');
    }

    const municipality = await Municipality.create(
      {
        name: request.name,
        region: request.region,
        minLatitude: request.geographicalBoundary.minLatitude,
        minLongitude: request.geographicalBoundary.minLongitude,
        maxLatitude: request.geographicalBoundary.maxLatitude,
        maxLongitude: request.geographicalBoundary.maxLongitude,
      },
      {
        transaction,
      }
    );

    const relationConfigs: RelationConfig[] = [];

    const assetBody = await createAssetHandler(
      request,
      relationConfigs,
      userId,
      municipality.dataValues,
      municipality.dataValues.id,
      AssetsType.MUNICIPALITY
    );

    await insertAsset(assetBody, transaction);
    if (municipalityMembershipEnabled()) {
      await grantMunicipality(userId, municipality.dataValues.id, transaction);
    }

    await transaction.commit();

    return municipality;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

function buildMunicipalityFilters(params: any) {
  return buildQuery(params, Municipality);
}

export async function listMunicipalities(
  params: any,
  page?: number,
  pageSize?: number,
  select?: boolean,
  municipalityIds?: string[],
): Promise<
  | Municipality[]
  | SelectResponse[]
  | {
      municipalities: Municipality[] | SelectResponse[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  municipalityIds = municipalityIds && (currentMunicipalScope()?.municipalityIds ?? municipalityIds);
  const filters = buildMunicipalityFilters(params);
  const attributes = select ? ['id', 'name'] : undefined;
  const isPaginated = page !== undefined && pageSize !== undefined;

  const queryOptions = {
    where: municipalityIds ? { [Op.and]: [filters, { id: { [Op.in]: municipalityIds } }] } : filters,
    attributes,
    order: [['updated_at', 'DESC']] as [string, string][],
  };

  let municipalities: Municipality[];
  let total: number | undefined;

  if (isPaginated) {
    const { rows, count } = await Municipality.findAndCountAll({
      ...queryOptions,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    municipalities = rows;
    total = count;
  } else {
    municipalities = await Municipality.findAll(queryOptions);
  }

  if (select) {
    const responses = municipalities.map(toSelectResponse);
    return isPaginated
      ? { municipalities: responses, total: total!, page, pageSize }
      : responses;
  }

  return isPaginated
    ? { municipalities, total: total!, page, pageSize }
    : municipalities;
}

export async function findMunicipalityById(
  id: string,
  transaction?: Transaction,
): Promise<Municipality> {
  const municipality = transaction
    ? await Municipality.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE })
    : await Municipality.findByPk(id);
  if (!municipality) {
    throw new Error('Municipality not found');
  }
  return municipality;
}

export async function deleteMunicipality(
  id: string,
  userId: string
): Promise<boolean> {
  const transaction = await Municipality.sequelize!.transaction();

  try {
    const scoped = municipalityMembershipEnabled();
    if (scoped) await assertMunicipalityMember(userId, id, transaction);
    const municipality = scoped
      ? await findMunicipalityById(id, transaction)
      : await Municipality.findByPk(id);

    if (!municipality) {
      throw new Error('municipality not found');
    }

    const municipalitiesWithDependencies =
      await analyzeMunicipalitiesDependencies(id);

    if (
      municipalitiesWithDependencies &&
      (municipalitiesWithDependencies.Municipality.Maps?.length ?? 0) > 0
    ) {
      if (scoped) throw new Error('Municipality has linked maps');
      await cascadeDeleteMunicipality(
        municipalitiesWithDependencies,
        userId,
        transaction
      );
    }

    const relationConfigs: RelationConfig[] = [];

    const assetsData = await deleteAssetHandler(
      id,
      userId,
      municipality.dataValues,
      relationConfigs
    );

    await municipality.destroy({ transaction });

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      transaction
    );

    await transaction.commit();

    return true;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function updateMunicipality(
  municipalityId: string,
  body: MunicipalityBody,
  userId: string
): Promise<Municipality> {
  const transaction = await Municipality.sequelize!.transaction();

  try {
    const scoped = municipalityMembershipEnabled();
    if (scoped) await assertMunicipalityMember(userId, municipalityId, transaction);
    const municipality = scoped
      ? await findMunicipalityById(municipalityId, transaction)
      : await findMunicipalityById(municipalityId);

    if (body.name && body.name !== municipality?.name) {
      const findMunicipalityByName = await findMunicipalityByNameService(
        body.name
      );
      if (findMunicipalityByName) {
        throw new Error('Municipality name already exists');
      }
    }

    municipality.name = body.name;
    municipality.region = body.region;
    municipality.minLatitude = body.geographicalBoundary.minLatitude;
    municipality.minLongitude = body.geographicalBoundary.minLongitude;
    municipality.maxLatitude = body.geographicalBoundary.maxLatitude;
    municipality.maxLongitude = body.geographicalBoundary.maxLongitude;

    await municipality.save({ transaction });

    const relationConfigs: RelationConfig[] = [];

    const municipalityWithAssociations =
      await findMunicipalityById(municipalityId);

    const assetsData = await updateAssetHandler(
      body,
      municipalityId,
      userId,
      municipalityWithAssociations.dataValues,
      relationConfigs
    );

    await updateAssetWithLineage(
      assetsData.assetId,
      assetsData.assetChange,
      assetsData.assetLineage,
      transaction,
      assetsData.name
    );

    await transaction.commit();

    return await findMunicipalityById(municipalityId);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function checkMunicipalityDependenciesService(
  municipalityId: string
) {
  if (!municipalityId) {
    throw new Error('municipalityId is required');
  }

  const municipality = await Municipality.findByPk(municipalityId);

  if (!municipality) {
    throw new Error('Municipality not found');
  }

  const dependencies = await analyzeMunicipalitiesDependencies(municipalityId);

  return dependencies;
}

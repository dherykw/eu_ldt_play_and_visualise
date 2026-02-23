// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Victor J. Ruiperez
 */
import { Municipality } from '@models/municipality.model.js';
import { col, fn, Op, where } from 'sequelize';
import { AssetsType, RelationConfig } from '../types/asset.type.js';
import { MunicipalityBody } from '../types/municipality.types.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';
import {
  analyzeMunicipalitiesDependencies,
  cascadeDeleteMunicipality,
} from './deleteDependencies/deleteMunicipality.service.js';

export async function findMunicipalityByNameService(
  name: string
): Promise<Municipality | null> {
  if (!name) {
    throw new Error('Name is required');
  }

  const municipality = await Municipality.findOne({
    where: where(fn('unaccent', col('name')), {
      [Op.iLike]: fn('unaccent', name),
    }),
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

    await transaction.commit();

    return municipality;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listMunicipalities(
  params: any,
  page?: number,
  pageSize?: number
): Promise<
  | Municipality[]
  | {
      municipalities: Municipality[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
  const filter = buildQuery(params, Municipality);

  if (page === undefined || pageSize === undefined) {
    const municipalities = await Municipality.findAll({
      where: filter,
      order: [['updated_at', 'DESC']],
    });
    return municipalities;
  }

  const offset = (page - 1) * pageSize;

  const { rows, count } = await Municipality.findAndCountAll({
    where: filter,
    order: [['updated_at', 'DESC']],
    limit: pageSize,
    offset: offset,
  });

  return {
    municipalities: rows,
    total: count,
    page,
    pageSize,
  };
}

export async function findMunicipalityById(
  id: string
): Promise<Municipality | null> {
  const municipality = await Municipality.findByPk(id);
  return municipality;
}

export async function deleteMunicipality(
  id: string,
  userId: string
): Promise<boolean> {
  const transaction = await Municipality.sequelize!.transaction();

  try {
    const municipality = await Municipality.findByPk(id);

    if (!municipality) {
      throw new Error('municipality not found');
    }

    const municipalitiesWithDependencies =
      await analyzeMunicipalitiesDependencies(id);

    if (
      municipalitiesWithDependencies &&
      (municipalitiesWithDependencies.Municipality.Maps?.length ?? 0) > 0
    ) {
      await cascadeDeleteMunicipality(
        municipalitiesWithDependencies,
        userId,
        transaction
      );
    }

    await municipality.destroy({ transaction });

    const assetsData = await deleteAssetHandler(id, userId);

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
): Promise<Municipality | null> {
  const transaction = await Municipality.sequelize!.transaction();

  try {
    const municipality = await Municipality.findByPk(municipalityId);

    if (!municipality) {
      throw new Error('municipality not found');
    }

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

    if (!municipalityWithAssociations) {
      throw new Error('Updated municipality not found after reload');
    }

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
      transaction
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

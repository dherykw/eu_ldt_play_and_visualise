// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Adriel García Díaz
 *   Diego Urseira
 *   Victor J. Ruiperez
 */
import { DataSource } from '@models/dataSource.model.js';
import { Municipality } from '@models/municipality.model.js';
import { col, fn, Op, where } from 'sequelize';
import {
  AssetsType,
  RelationConfig,
  RelationType,
} from '../types/asset.type.js';
import { MunicipalityBody } from '../types/municipality.types.js';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../utils/assetHelper.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { insertAsset, updateAssetWithLineage } from './asset.service.js';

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

    if (request.dataSources !== undefined && request.dataSources?.length > 0) {
      const datasourceIds: string[] = request.dataSources.map((id: string) =>
        id.trim()
      );
      const datasourceInstances = await DataSource.findAll({
        where: {
          id: {
            [Op.in]: datasourceIds,
          },
        },
      });
      await municipality.setDataSources(datasourceInstances, { transaction });
    }

    const fullMunicipality = await municipality.reload({
      include: [
        {
          model: DataSource,
        },
      ],
      transaction,
    });

    const relationConfigs: RelationConfig[] = [
      { relationName: 'DataSources', relationType: RelationType.PARENT },
    ];

    const assetBody = await createAssetHandler(
      request,
      relationConfigs,
      userId,
      fullMunicipality.dataValues,
      fullMunicipality.dataValues.id,
      AssetsType.MUNICIPALITY
    );

    await insertAsset(assetBody, transaction);

    await transaction.commit();

    return fullMunicipality;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listMunicipalities(params: any): Promise<Municipality[]> {
  const filter = buildQuery(params, Municipality);
  const municipalities = await Municipality.findAll({
    where: filter,
    include: [
      {
        model: DataSource,
      },
    ],
  });
  return municipalities;
}

export async function findMunicipalityById(
  id: string
): Promise<Municipality | null> {
  const municipality = await Municipality.findByPk(id, {
    include: [
      {
        model: DataSource,
      },
    ],
  });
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

    await municipality.setDataSources([], { transaction });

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
    const municipality = await Municipality.findByPk(municipalityId, {
      include: [
        {
          model: DataSource,
        },
      ],
    });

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

    if (body.dataSources !== undefined) {
      if (body.dataSources.length > 0) {
        const datasourceInstances = await DataSource.findAll({
          where: {
            id: {
              [Op.in]: body.dataSources.map((id) => id.trim()),
            },
          },
        });
        await municipality.setDataSources(datasourceInstances, { transaction });
      } else {
        // If dataSources is an empty array, clear all associations
        await municipality.setDataSources([], { transaction });
      }
    }

    const relationConfigs: RelationConfig[] = [
      { relationName: 'DataSources', relationType: RelationType.PARENT },
    ];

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

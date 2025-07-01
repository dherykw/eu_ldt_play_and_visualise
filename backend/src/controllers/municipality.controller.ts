import { getAssetByDataId } from '@services/asset.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { Municipality } from '../models/municipality.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import {
  deleteMunicipality,
  findMunicipalityById,
  findMunicipalityByNameService,
  insertMunicipalityBBDD,
  listMunicipalities,
  updateMunicipality,
} from '../services/municipality.service.js';
import {
  ActionType,
  AssetChangeType,
  AssetLineageType,
  RelationType,
} from '../types/asset.type.js';
import { FilterParams, FilterRoute } from '../types/filter.type.js';
import {
  MunicipalityBody,
  MunicipalityParams,
} from '../types/municipality.types';
import { extractPrimitiveValues } from '../utils/processJson.js';
import { updateAsset } from './asset.controller.js';

function isMunicipalityBodyValid(body: MunicipalityBody): boolean {
  if (!body?.name || !body?.region || !body?.geographicalBoundary) {
    return false;
  }

  const { minLatitude, minLongitude, maxLatitude, maxLongitude } =
    body.geographicalBoundary;

  const geographicalFieldsAreValid =
    minLatitude !== undefined &&
    minLongitude !== undefined &&
    maxLatitude !== undefined &&
    maxLongitude !== undefined;

  const dataSourcesAreValid =
    body.dataSources === undefined ||
    (Array.isArray(body.dataSources) &&
      body.dataSources.every(
        (id) => typeof id === 'string' && id.trim().length > 0
      ));

  return geographicalFieldsAreValid && dataSourcesAreValid;
}

function createResponse(municipality: any) {
  return {
    id: municipality.dataValues.id,
    name: municipality.dataValues.name,
    region: municipality.dataValues.region,
    geographicalBoundary: {
      minLatitude: municipality.dataValues.minLatitude,
      minLongitude: municipality.dataValues.minLongitude,
      maxLatitude: municipality.dataValues.maxLatitude,
      maxLongitude: municipality.dataValues.maxLongitude,
    },
    dataSources: municipality.dataValues.DataSources ?? [],
  };
}

export const insertMunicipality = async (
  request: FastifyRequest<{ Body: MunicipalityBody }>,
  reply: FastifyReply
): Promise<void> => {
  const t = await Municipality.sequelize?.transaction();

  try {
    if (!isMunicipalityBodyValid(request.body)) {
      await t!.rollback();
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Mandatory information is missing' });
    }

    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    const municipality = await insertMunicipalityBBDD(
      request.body,
      t,
      userInfo.sub
    );

    const response = createResponse(municipality);

    await t!.commit();

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(response);
  } catch (error) {
    await t!.rollback();
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating municipality',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const getAllMunicipalities = async (
  request: FastifyRequest<FilterRoute>,
  reply: FastifyReply
): Promise<void> => {
  try {
    let filters: FilterParams[] = [];

    if (request.query.filters) {
      try {
        filters = JSON.parse(request.query.filters);
      } catch (error) {
        return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Invalid filters format',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const municipalities = await listMunicipalities(filters);

    const response = municipalities.map((municipality) => ({
      id: municipality.dataValues.id,
      name: municipality.dataValues.name,
      region: municipality.dataValues.region,
      geographicalBoundary: {
        minLatitude: municipality.dataValues.minLatitude,
        minLongitude: municipality.dataValues.minLongitude,
        maxLatitude: municipality.dataValues.maxLatitude,
        maxLongitude: municipality.dataValues.maxLongitude,
      },
      dataSources: municipality.dataValues.DataSources || [],
    }));

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error) {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching municipalities',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const getMunicipalityById = async (
  request: FastifyRequest<{ Params: MunicipalityParams }>,
  reply: FastifyReply
): Promise<void> => {
  try {
    const { id } = request.params;

    if (!id) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'ID is required',
      });
    }

    const municipality = await findMunicipalityById(id);

    if (!municipality) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Municipality not found',
      });
    }

    const response = createResponse(municipality);

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error) {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching municipality',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const deleteMunicipalityById = async (
  request: FastifyRequest<{ Params: MunicipalityParams }>,
  reply: FastifyReply
): Promise<void> => {
  const t = await Municipality.sequelize?.transaction();

  try {
    const { id } = request.params;

    if (!id) {
      await t!.rollback();
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'ID is required',
      });
    }

    const municipality = await deleteMunicipality(id, t);

    if (!municipality) {
      await t!.rollback();
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Municipality not found',
      });
    }

    const asset = await getAssetByDataId(id);

    if (!asset) {
      await t!.rollback();
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Asset not found',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    const assetChange: AssetChangeType = {
      user_id: userInfo.sub,
      action: ActionType.DELETE,
    };

    const assetLineage: AssetLineageType[] = [];

    await updateAsset(asset.dataValues.id, assetChange, assetLineage, t);

    await t!.commit();

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    await t!.rollback();
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting municipality',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const updateMunicipalityById = async (
  request: FastifyRequest<{
    Body: MunicipalityBody;
    Params: MunicipalityParams;
  }>,
  reply: FastifyReply
): Promise<void> => {
  const t = await Municipality.sequelize?.transaction();

  try {
    const { id } = request.params;

    if (!id) {
      await t!.rollback();
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'ID is required',
      });
    }

    if (!isMunicipalityBodyValid(request.body)) {
      await t!.rollback();
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Mandatory information is missing' });
    }

    const municipality = await updateMunicipality(id, request.body, t);

    if (!municipality) {
      await t!.rollback();
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Municipality not found',
      });
    }

    const response = createResponse(municipality);

    const asset = await getAssetByDataId(response.id);

    if (!asset) {
      await t!.rollback();
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: 'Asset not found',
      });
    }

    const fields = extractPrimitiveValues(request.body);

    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    const assetChange: AssetChangeType = {
      user_id: userInfo.sub,
      action: ActionType.UPDATE,
      fields,
    };

    const assetLineage: AssetLineageType[] = (
      municipality.dataValues.DataSources ?? []
    ).map((data) => ({
      asset_id: data.id,
      relation: RelationType.PARENT,
    }));

    await updateAsset(asset.dataValues.id, assetChange, assetLineage, t);

    await t!.commit();

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error) {
    await t!.rollback();
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating municipality',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const getMunicipalityByName = async (
  request: FastifyRequest<{ Params: { name: string } }>,
  reply: FastifyReply
): Promise<void> => {
  try {
    const { name } = request.params;

    if (!name) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Name is required',
      });
    }

    const municipality = await findMunicipalityByNameService(name);

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(municipality ? [municipality] : []);
  } catch (error) {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching municipality by name',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

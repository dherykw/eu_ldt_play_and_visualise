import {
  deleteMunicipality,
  findMunicipalityById,
  insertMunicipalityBBDD,
  listMunicipalities,
} from '@services/municipality.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import {
  MunicipalityBody,
  MunicipalityParams,
} from '../types/municipality.types';
import { FilterParams, FilterRoute } from '../types/filter.type';

export const insertMunicipality = async (
  request: FastifyRequest<{ Body: MunicipalityBody }>,
  reply: FastifyReply
): Promise<void> => {
  try {
    const {
      name,
      region,
      geographicalBoundary: {
        minLatitude,
        minLongitude,
        maxLatitude,
        maxLongitude,
      },
      dataSources = [],
    } = request.body;

    if (
      !name ||
      !region ||
      !minLatitude ||
      !minLongitude ||
      !maxLatitude ||
      !maxLongitude ||
      !dataSources
    ) {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Mandatory information is missing' });
    }

    const municipalityData = {
      name,
      region,
      minLatitude,
      minLongitude,
      maxLatitude,
      maxLongitude,
      dataSources,
    };

    const municipality = await insertMunicipalityBBDD(municipalityData);

    const response = {
      id: municipality.dataValues.id,
      name: municipality.dataValues.name,
      region: municipality.dataValues.region,
      geographicalBoundary: {
        minLatitude: municipality.dataValues.minLatitude,
        minLongitude: municipality.dataValues.minLongitude,
        maxLatitude: municipality.dataValues.maxLatitude,
        maxLongitude: municipality.dataValues.maxLongitude,
      },
      dataSources: municipality.dataValues.dataSources || [],
    };

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(response);
  } catch (error) {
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
      dataSources: municipality.dataValues.dataSources || [],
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

    const response = {
      id: municipality.dataValues.id,
      name: municipality.dataValues.name,
      region: municipality.dataValues.region,
      geographicalBoundary: {
        minLatitude: municipality.dataValues.minLatitude,
        minLongitude: municipality.dataValues.minLongitude,
        maxLatitude: municipality.dataValues.maxLatitude,
        maxLongitude: municipality.dataValues.maxLongitude,
      },
      dataSources: municipality.dataValues.dataSources || [],
    };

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
  try {
    const { id } = request.params;

    if (!id) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'ID is required',
      });
    }

    await deleteMunicipality(id);

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error deleting municipality',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

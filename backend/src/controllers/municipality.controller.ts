// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Adriel García Díaz
 *   Victor J. Ruiperez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { authProvider } from '../providers/provider-resolver.js';
import {
  deleteMunicipality,
  findMunicipalityById,
  findMunicipalityByNameService,
  insertMunicipalityBBDD,
  listMunicipalities,
  updateMunicipality,
} from '../services/municipality.service.js';
import { FilterParams, FilterRoute } from '../types/filter.type.js';
import {
  MunicipalityBody,
  MunicipalityParams,
} from '../types/municipality.types';
import { Roles } from '../types/roles.enum.js';
import {
  toMunicipalityResponse,
  toMunicipalityTechnicianResponse,
} from '../utils/municipalities.mapper.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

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
    maxLongitude !== undefined &&
    maxLatitude > minLatitude &&
    maxLongitude > minLongitude;

  const dataSourcesAreValid =
    body.dataSources === undefined ||
    (Array.isArray(body.dataSources) &&
      body.dataSources.every(
        (id) => typeof id === 'string' && id.trim().length > 0
      ));

  return geographicalFieldsAreValid && dataSourcesAreValid;
}

export const insertMunicipality = async (
  request: FastifyRequest<{ Body: MunicipalityBody }>,
  reply: FastifyReply
): Promise<void> => {
  try {
    if (!isMunicipalityBodyValid(request.body)) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating municipality',
        details:
          'Invalid request data. Please check required fields and data format.',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    const municipality = await insertMunicipalityBBDD(
      request.body,
      userInfo.sub
    );

    const response = toMunicipalityResponse(municipality);

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(response);
  } catch {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error creating municipality',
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
      } catch {
        return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error Listing municipalities',
          details: 'Invalid filters format',
        });
      }
    }

    const municipalities = await listMunicipalities(filters);

    const { roles } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    let response;

    if (roles.includes(Roles.TECHNICIAN)) {
      response = municipalities.map((municipality) =>
        toMunicipalityTechnicianResponse(municipality)
      );
    } else {
      response = municipalities.map((municipality) =>
        toMunicipalityResponse(municipality)
      );
    }

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(response));
  } catch {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching municipalities',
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
        error: 'Error fetching municipality',
        details: 'Municipality not found',
      });
    }

    const { roles } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    let response;

    if (roles.includes(Roles.TECHNICIAN)) {
      response = toMunicipalityTechnicianResponse(municipality);
    } else {
      response = toMunicipalityResponse(municipality);
    }

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(response));
  } catch {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching municipality',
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
        error: 'Error deleting municipality',
        details: 'ID is required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    const municipality = await deleteMunicipality(id, userInfo.sub);

    if (!municipality) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting municipality',
        details: 'Municipality not found',
      });
    }

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    if (error instanceof Error && error.message === 'municipality not found') {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error deleting municipality', details: error.message });
    }
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error deleting municipality',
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
  try {
    const { id } = request.params;

    if (!id) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating municipality',
        details: 'ID is required',
      });
    }

    if (!isMunicipalityBodyValid(request.body)) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating municipality',
        details: 'Invalid request body',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    const municipality = await updateMunicipality(
      id,
      request.body,
      userInfo.sub
    );

    const response = toMunicipalityResponse(municipality);

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(response);
  } catch (error) {
    if (error instanceof Error && error.message === 'municipality not found') {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error updating municipality', details: error.message });
    }
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error updating municipality',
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
        error: 'Error fetching municipality by name',
        details: 'Name is required',
      });
    }

    const municipality = await findMunicipalityByNameService(name);

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(municipality ? [municipality] : []);
  } catch {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error fetching municipality by name',
    });
  }
};

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Victor J. Ruiperez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { validate as isValidUUID } from 'uuid';
import { Municipality } from '../models/municipality.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import {
  checkMunicipalityDependenciesService,
  deleteMunicipality,
  findMunicipalityById,
  findMunicipalityByNameService,
  insertMunicipalityBBDD,
  listMunicipalities,
  updateMunicipality,
} from '../services/municipality.service.js';
import { FilterRoute } from '../types/filter.type.js';
import {
  MunicipalityBody,
  MunicipalityParams,
} from '../types/municipality.types';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { toMunicipalityResponse } from '../utils/municipalities.mapper.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const FILE = 'municipality.controller.ts';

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

  return geographicalFieldsAreValid;
}

export const insertMunicipality = async (
  request: FastifyRequest<{ Body: MunicipalityBody }>,
  reply: FastifyReply
): Promise<void> => {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'insertMunicipality';
  try {
    if (!isMunicipalityBodyValid(request.body)) {
      request.raw.context!.errorMessage =
        'Request validation failed: invalid request body for municipality creation';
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
  } catch (error: unknown) {
    serializeErrorForLogging(request, error);

    if(error instanceof Error && error.message.toLocaleLowerCase().includes('municipality name already exists')) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error creating municipality',
        details: 'Municipality name already exists',
      });
    }
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating municipality',
    });
  }
};

export const getAllMunicipalities = async (
  request: FastifyRequest<FilterRoute>,
  reply: FastifyReply
): Promise<void> => {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'getAllMunicipalities';
  try {
    let filters;
    try {
      filters = getFilters(request.query.filters, Municipality);
    } catch {
      request.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error Listing municipalities',
        details: FILTERS_ERROR_MESSAGE,
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    if (!userInfo.sub) {
      request.raw.context!.errorMessage =
        'Authorization failed: userInfo.sub is missing from token';
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error fetching municipalities',
        details: 'UserId is required',
      });
    }

    const page = request.query.page
      ? Math.max(1, parseInt(request.query.page, 10) || 1)
      : undefined;
    const pageSize = request.query.pageSize
      ? Math.min(50, Math.max(1, parseInt(request.query.pageSize, 10) || 10))
      : undefined;

    const select = request.query.select === 'true';

    const result = await listMunicipalities(filters, page, pageSize, select);

    const municipalities = Array.isArray(result)
      ? result
      : result.municipalities;
    const response = select
      ? municipalities
      : municipalities.map(toMunicipalityResponse);

    const responseData = Array.isArray(result)
      ? response
      : {
          data: response,
          pagination: {
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: Math.ceil(result.total / result.pageSize),
          },
        };

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responseData));
  } catch (error: unknown) {
    serializeErrorForLogging(request, error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching municipalities',
    });
  }
};

export const getMunicipalityById = async (
  request: FastifyRequest<{ Params: MunicipalityParams }>,
  reply: FastifyReply
): Promise<void> => {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'getMunicipalityById';
  try {
    const { id } = request.params;

    if (!isValidUUID(id)) {
      request.raw.context!.errorMessage =
        'Request validation failed: required path parameter "id" is missing';
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching municipality',
        details: 'ID is required',
      });
    }

    const municipality = await findMunicipalityById(id);

    if (!municipality) {
      request.raw.context!.errorMessage =
        'Data retrieval failed: no municipality record found for the provided id in the database';
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching municipality',
        details: 'Municipality not found',
      });
    }

    const response = toMunicipalityResponse(municipality);

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(response));
  } catch (error: unknown) {
    serializeErrorForLogging(request, error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching municipality',
    });
  }
};

export const deleteMunicipalityById = async (
  request: FastifyRequest<{ Params: MunicipalityParams }>,
  reply: FastifyReply
): Promise<void> => {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'deleteMunicipalityById';
  try {
    const { id } = request.params;

    if (!id) {
      request.raw.context!.errorMessage =
        'Request validation failed: required path parameter "id" is missing';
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
      request.raw.context!.errorMessage =
        'Data retrieval failed: no municipality record found for the provided id in the database';
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting municipality',
        details: 'Municipality not found',
      });
    }

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT).send();
  } catch (error) {
    if (error instanceof Error && error.message === 'municipality not found') {
      request.raw.context!.errorMessage = error.message;
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error deleting municipality',
        details: 'Municipality not found',
      });
    }
    serializeErrorForLogging(request, error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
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
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'updateMunicipalityById';
  try {
    const { id } = request.params;

    if (!isValidUUID(id)) {
      request.raw.context!.errorMessage =
        'Request validation failed: required path parameter "id" is missing';
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating municipality',
        details: 'ID is required',
      });
    }

    if (!isMunicipalityBodyValid(request.body)) {
      request.raw.context!.errorMessage =
        'Request validation failed: invalid request body for municipality update';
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
    if (error instanceof Error && error.message.toLocaleLowerCase().includes('municipality not found')) {
      request.raw.context!.errorMessage = error.message;
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating municipality',
        details: 'Municipality not found',
      });
    }

    if(error instanceof Error && error.message.toLocaleLowerCase().includes('municipality name already exists')) {
      request.raw.context!.errorMessage = error.message;
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error updating municipality',
        details: 'Municipality name already exists',
       });
     }
     
    serializeErrorForLogging(request, error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating municipality',
    });
  }
};

export const getMunicipalityByName = async (
  request: FastifyRequest<{ Params: { name: string } }>,
  reply: FastifyReply
): Promise<void> => {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'getMunicipalityByName';
  try {
    const { name } = request.params;

    if (!name) {
      request.raw.context!.errorMessage =
        'Request validation failed: required path parameter "name" is missing';
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error fetching municipality by name',
        details: 'Name is required',
      });
    }

    const municipality = await findMunicipalityByNameService(name);

    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(municipality ? [municipality] : []);
  } catch (error: unknown) {
    serializeErrorForLogging(request, error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error fetching municipality by name',
    });
  }
};

export const checkMunicipalityDependencies = async (
  req: FastifyRequest<{ Params: MunicipalityParams }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'checkMunicipalityDependencies';
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      req.raw.context!.errorMessage =
        'Request validation failed: required path parameter "id" is missing';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error checking municipality dependencies',
        details: 'ID is required',
      });
    }

    const dependencies = await checkMunicipalityDependenciesService(id);
    const hasDependencies = (dependencies?.Municipality?.Maps?.length ?? 0) > 0;

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      hasDependencies,
      dependencies: hasDependencies ? dependencies : null,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message.includes('Municipality not found')) {
        req.raw.context!.errorMessage = error.message;
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: 'Error checking municipality dependencies',
          details: 'Municipality not found',
        });
      }
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error checking municipality dependencies',
    });
  }
};

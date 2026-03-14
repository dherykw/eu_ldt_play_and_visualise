// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Pablo Bruixola
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { authProvider } from '../providers/provider-resolver.js';
import {
  createUserCookiesPolicyService,
  findCookiePolicyByUserIdService,
  updateUserCookiesPolicyService,
} from '../services/cookies-policy.service.js';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import { validate as isValidUUID } from 'uuid';

const FILE = 'cookies-policy.controller.ts';

export const createUserCookiesPolicy = async (
  req: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'createUserCookiesPolicy';
  try {
    const { body } = req;
    if (!body || !Array.isArray(body) || body.some((item) => !isValidUUID(item.cookie_id))) {
      req.raw.context!.errorMessage = 'Body is required';
      res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating cookie policy',
        details: 'Body is required',
      });
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      req.raw.context!.errorMessage = 'User ID is required';
      res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error creating cookie policy',
        details: 'User ID is required',
      });
      return;
    }

    const result = await createUserCookiesPolicyService(body, userInfo.sub);

    const sanitizedResult = result.length > 0 ? sanitizeResponse(result) : [];

    res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send(sanitizedResult);
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('Cookie policy already accepted')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT).send({
        error: 'Error creating cookie policy',
        details: 'Cookie policy already accepted',
      });
    }

    if (errorMessage.includes('Invalid data')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating cookie policy',
        details: 'Invalid data provided',
      });
    }

    if (errorMessage.includes('Cookie not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error creating cookie policy',
        details: 'Cookie not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating cookie policy',
    });
  }
};

export const findCookiePolicyByUserId = async (
  request: FastifyRequest<{ Params: { userId: string } }>,
  reply: FastifyReply
): Promise<void> => {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'findCookiePolicyByUserId';
  const { userId } = request.params;

  if (!isValidUUID(userId)) {
    request.raw.context!.errorMessage = 'UserId is required';
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error finding user cookies policy',
      details: 'UserId is required',
    });
  }

  try {
    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    if (userInfo.sub !== userId) {
      request.raw.context!.errorMessage =
        'Unauthorized access to user cookies policy';
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error finding user cookies policy',
        details: 'Unauthorized access to user cookies policy',
      });
    }

    const result = await findCookiePolicyByUserIdService(userId);

    const sanitizedResult = result.length > 0 ? sanitizeResponse(result) : [];

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizedResult);
  } catch (error) {
    const errorMessage = String(error);

    if (errorMessage.includes('User ID is required')) {
      request.raw.context!.errorMessage = errorMessage;
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error finding user cookies policy',
        details: 'User ID is required',
      });
    }

    serializeErrorForLogging(request, error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error finding user cookies policy',
    });
  }
};

export const updateUserCookiesPolicy = async (
  req: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'updateUserCookiesPolicy';
  try {
    const { body } = req;

    if (!body || !Array.isArray(body) || body.some((item) => !isValidUUID(item.cookie_id))) {
      req.raw.context!.errorMessage = 'Body is required';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating cookie policy',
        details: 'Body is required',
      });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      req.raw.context!.errorMessage = 'User ID is required';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED).send({
        error: 'Error updating cookie policy',
        details: 'User ID is required',
      });
    }

    const result = await updateUserCookiesPolicyService(body, userInfo.sub);

    const sanitizedResult = result.length > 0 ? sanitizeResponse(result) : [];

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizedResult);
  } catch (error: unknown) {
    const errorMessage = String(error);

    if (errorMessage.includes('Invalid data')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating cookie policy',
        details: 'Invalid data provided',
      });
    }

    if (errorMessage.includes('Cookie not found')) {
      req.raw.context!.errorMessage = errorMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error updating cookie policy',
        details: 'Cookie not found',
      });
    }

    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error updating cookie policy',
    });
  }
};

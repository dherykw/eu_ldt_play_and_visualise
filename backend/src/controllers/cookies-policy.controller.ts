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
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

export const createUserCookiesPolicy = async (
  req: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { body } = req;

    if (!body) {
      res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Body is required' });
      return;
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      res
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'User ID is required' });
      return;
    }

    const result = await createUserCookiesPolicyService(body, userInfo.sub);

    res.status(HTTP_CONSTANTS.HTTP_STATUS_CREATED).send({
      data: result,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Cookie policy already accepted')) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_CONFLICT)
        .send({ error: 'Error creating cookie policy', details: errorMessage });
    }

    if (
      errorMessage.includes('Invalid data') ||
      errorMessage.includes('Cookie not found')
    ) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error creating cookie policy', details: errorMessage });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error creating cookie policy',
    });
  }
};

export const findCookiePolicyByUserId = async (
  request: FastifyRequest<{ Params: { userId: string } }>,
  reply: FastifyReply
): Promise<void> => {
  const { userId } = request.params;

  if (!userId) {
    return reply
      .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
      .send({ error: 'UserId is required' });
  }

  try {
    const { userInfo } = await authProvider.getUserInfo(
      request.cookies.access_token
    );

    if (userInfo.sub !== userId) {
      return reply
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'Unauthorized access to user cookies policy' });
    }

    const result = await findCookiePolicyByUserIdService(userId);

    const sanitizedResult = result.length > 0 ? sanitizeResponse(result) : [];

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(sanitizedResult);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('User ID is required')) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error finding user cookies policy',
        details: errorMessage,
      });
    }

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error finding user cookies policy',
    });
  }
};

export const updateUserCookiesPolicy = async (
  req: FastifyRequest<{ Body: CreateUserCookiesPolicyBody[] }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { body } = req;

    if (!body) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Body is required' });
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED)
        .send({ error: 'User ID is required' });
    }

    const result = await updateUserCookiesPolicyService(body, userInfo.sub);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      data: result,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (
      errorMessage.includes('Invalid data') ||
      errorMessage.includes('Cookie not found')
    ) {
      return res
        .status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST)
        .send({ error: 'Error updating cookie policy', details: errorMessage });
    }

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error updating cookie policy',
    });
  }
};

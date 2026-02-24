// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Victor J. Ruiperez
 */
import Cookie from '@models/cookie.model.js';
import { findCookiesService } from '@services/cookies.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { serializeErrorForLogging } from '../utils/errorUtils.js';

const FILE = 'cookies.controller.ts';

export const findAllCookies = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<Cookie[]> => {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'findAllCookies';
  try {
    const cookies: Cookie[] = await findCookiesService();
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(cookies);
  } catch (error) {
    serializeErrorForLogging(request, error);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error finding cookies',
    });
  }
};

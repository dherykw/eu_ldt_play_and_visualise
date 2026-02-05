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

export const findAllCookies = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<Cookie[]> => {
  try {
    const cookies: Cookie[] = await findCookiesService();
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(cookies);
  } catch {
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error finding cookies',
    });
  }
};

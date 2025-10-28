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
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error finding cookies',
    });
  }
};

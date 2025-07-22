import Cookie from '@models/cookie.model.js';
import { findCookiesService } from '@services/cookies.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';

export const findAllCookies = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<Cookie[]> => {
  try {
    const cookies: Cookie[] = await findCookiesService();
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(cookies);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Connection')) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_SERVICE_UNAVAILABLE).send({
        error: 'Database connection error',
        details: 'Service temporarily unavailable',
      });
    }

    if (errorMessage.includes('timeout')) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_REQUEST_TIMEOUT).send({
        error: 'Request timeout',
        details: 'The request took too long to process',
      });
    }

    if (errorMessage.includes('SequelizeValidationError')) {
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Data validation error',
        details: errorMessage,
      });
    }

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error finding cookies',
      details: errorMessage,
    });
  }
};

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { NotificationsService } from '../services/notifications.service.js';

export async function createNotification(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const { DATALAYER_ID, API_KEY } = request.params as {
    DATALAYER_ID: string;
    API_KEY: string;
  };
  const payload = request.body as object;

  try {
    await NotificationsService.createNotification(
      DATALAYER_ID,
      API_KEY,
      payload,
      new Date()
    );
    return reply
      .code(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send({ message: 'Notification received' });
  } catch (error) {
    request.log.error(
      { message: (error as Error).message },
      'Error saving notification:'
    );
    return reply.code(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Bad Request',
      message: (error as Error).message,
    });
  }
}

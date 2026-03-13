// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { NotificationsService } from '../services/notifications.service.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { validate as isValidUUID } from 'uuid';

const FILE = 'notifications.controller.ts';

export async function createNotification(
  request: FastifyRequest,
  reply: FastifyReply
) {
  request.raw.context!.file = FILE;
  request.raw.context!.function = 'createNotification';
  const { DATALAYER_ID, API_KEY } = request.params as {
    DATALAYER_ID: string;
    API_KEY: string;
  };

    if (!isValidUUID(DATALAYER_ID)) {
    request.raw.context!.errorMessage =
      'Request validation failed: required path parameter "dataLayerId" is missing';
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: 'Error checking data source dependencies',
      details: 'dataLayerId is required',
    });
  }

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
    serializeErrorForLogging(request, error);

    const errorMessage = String(error);
    if (errorMessage.toLocaleLowerCase().includes('invalid request for datalayer')) {
      request.raw.context!.errorMessage = errorMessage;
      return reply.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error saving notification',
        details: 'Data layer not found for the provided dataLayerId and API key',
      });
    }
    return reply.code(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Error saving notification',
    });
  }
}

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import {
  listInstancesService,
  getInstanceByIdService,
} from '@services/instance.service.js';
import { authProvider } from '../providers/provider-resolver.js';
import { FilterRoute } from '../types/filter.type.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const LIST_ERROR_MESSAGE = 'Error fetching instances';
const GET_FILE_ERROR_MESSAGE = 'Error fetching instance file';

export const listInstances = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  try {
    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
          error: LIST_ERROR_MESSAGE,
          details: 'Invalid filters format',
        });
      }
    }

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    if (!userInfo.sub) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: LIST_ERROR_MESSAGE,
        details: 'Invalid user information',
      });
    }

    const responses = await listInstancesService(filters, userInfo.sub);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch {
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: LIST_ERROR_MESSAGE,
    });
  }
};

export const getInstanceFile = async (
  req: FastifyRequest<{ Params: { instanceId: string } }>,
  res: FastifyReply
): Promise<void> => {
  try {
    const { instanceId } = req.params;

    const { userInfo } = await authProvider.getUserInfo(
      req.cookies.access_token
    );

    const instance = await getInstanceByIdService(instanceId, userInfo.sub);

    if (!instance) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: GET_FILE_ERROR_MESSAGE,
        details: 'Instance not found',
      });
    }

    if (!instance.document) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND).send({
        error: GET_FILE_ERROR_MESSAGE,
        details: 'Document not found for this instance',
      });
    }

    res.header(
      'Content-Disposition',
      `attachment; filename="report-${instanceId}.pdf"`
    );
    res.header('Content-Type', 'application/octet-stream');
    return res.send(instance.document.content);
  } catch (error) {
    if ((error as any)?.statusCode === HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN) {
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: GET_FILE_ERROR_MESSAGE,
        details: 'Forbidden: You do not have access to this instance',
      });
    }
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
      error: GET_FILE_ERROR_MESSAGE,
    });
  }
};

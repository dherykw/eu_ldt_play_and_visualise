// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { listInstancesService } from '@services/instance.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { authProvider } from '../providers/provider-resolver.js';
import { FilterRoute } from '../types/filter.type.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const FILE = 'instance.controller.ts';
const LIST_ERROR_MESSAGE = 'Error fetching instances';

export const listInstances = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listInstances';
  try {
    let filters: any[] = [];

    if (req.query.filters) {
      try {
        filters = JSON.parse(req.query.filters);
      } catch {
        req.raw.context!.errorMessage = 'Invalid filters format';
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
      req.raw.context!.errorMessage = 'Invalid user information';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: LIST_ERROR_MESSAGE,
        details: 'Invalid user information',
      });
    }

    const responses = await listInstancesService(filters, userInfo.sub);
    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responses));
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: LIST_ERROR_MESSAGE,
    });
  }
};

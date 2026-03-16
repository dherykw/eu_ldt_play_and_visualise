// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { listInstancesService } from '@services/instance.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { Instance } from '../models/instance.model.js';
import { authProvider } from '../providers/provider-resolver.js';
import { FilterRoute } from '../types/filter.type.js';
import { serializeErrorForLogging } from '../utils/errorUtils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';

const FILE = 'instance.controller.ts';
const LIST_ERROR_MESSAGE = 'Error fetching instances';

export const listInstances = async (
  req: FastifyRequest<FilterRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'listInstances';
  try {
    let filters;
    try {
      filters = getFilters(req.query.filters, Instance);
    } catch {
      req.raw.context!.errorMessage = FILTERS_ERROR_MESSAGE;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: LIST_ERROR_MESSAGE,
        details: FILTERS_ERROR_MESSAGE,
      });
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

    const page = req.query.page
      ? Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      : undefined;
    const pageSize = req.query.pageSize
      ? Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10))
      : undefined;

    const result = await listInstancesService(
      filters,
      userInfo.sub,
      page,
      pageSize
    );

    const instances = Array.isArray(result) ? result : result.instances;
    const response = instances;

    const responseData = Array.isArray(result)
      ? response
      : {
          data: response,
          pagination: {
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: Math.ceil(result.total / result.pageSize),
          },
        };

    return res
      .status(HTTP_CONSTANTS.HTTP_STATUS_OK)
      .send(sanitizeResponse(responseData));
  } catch (error) {
    serializeErrorForLogging(req, error);
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: LIST_ERROR_MESSAGE,
    });
  }
};

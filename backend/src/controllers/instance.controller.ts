// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { getInstanceByIdService, listInstancesService } from '@services/instance.service.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { Instance } from '../models/instance.model.js';
import { FilterRoute } from '../types/filter.type.js';
import { PublishInstanceRoute } from '../types/marketplace.type.js';
import { AccessTypeEnum, getUserInfoSummary, hasAccessToRecord } from '../utils/access.utils.js';
import {
  FILTERS_ERROR_MESSAGE,
  getFilters,
} from '../utils/buildQueryFilter.js';
import { handleControllerError } from '../utils/errorUtils.js';
import { parseCategoriesArray, publishAssetToMarketplace, validateMarketplaceConfig } from '../utils/marketplace.utils.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const FILE = 'instance.controller.ts';
const LIST_ERROR_MESSAGE = 'Error fetching instances';

function addActionsToInstance(
  instance: any,
  userId: string,
  userRoles: string[],
  permissions: string[]
) {
  const canPublish = instance.report
    ? hasAccessToRecord(
        AccessTypeEnum.WRITE,
        {
          owner: instance.report.owner_id,
          scope: instance.report.scope,
          restricted_read: instance.report.restricted_read,
          restricted_write: instance.report.restricted_write,
        },
        { id: userId, roles: userRoles, permissions }
      )
    : false;

  return {
    ...instance,
    actions: { canPublish },
  };
}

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

    const { userId, userRoles, permissions } = await getUserInfoSummary(
      req.cookies.access_token
    );

    const page = req.query.page
      ? Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      : undefined;
    const pageSize = req.query.pageSize
      ? Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10))
      : undefined;

    const result = await listInstancesService(
      filters,
      userId,
      userRoles,
      permissions,
      page,
      pageSize
    );

    const instances = Array.isArray(result) ? result : result.instances;
    
    const instancesWithActions = instances.map((instance) =>
      addActionsToInstance(instance, userId, userRoles, permissions)
    );

    const responseData = Array.isArray(result)
      ? instancesWithActions
      : {
          data: instancesWithActions,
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
    handleControllerError(req, res, error, 'fetching instances', 'instance');
  }
};

export const publishInstance = async (
  req: FastifyRequest<PublishInstanceRoute>,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'publishInstance';

  try {
    const baseUrl = validateMarketplaceConfig(req, res, 'instance');
    if (!baseUrl) return;

    const { instanceId } = req.params;

    const instance = await getInstanceByIdService(instanceId);

    if (!instance?.report || !instance.document?.content) {
      req.raw.context!.errorMessage = 'Instance not found or has no document';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST).send({
        error: 'Error publishing instance',
        details: 'Instance not found',
      });
    }

    const { userId, userRoles, permissions } = await getUserInfoSummary(
      req.cookies.access_token
    );

    const hasAccess = hasAccessToRecord(
      AccessTypeEnum.WRITE,
      { owner: instance.report.owner_id, scope: instance.report.scope },
      { id: userId, roles: userRoles, permissions }
    );

    if (!hasAccess) {
      const forbiddenMessage = 'You do not have permission to publish this instance';
      req.raw.context!.errorMessage = forbiddenMessage;
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_FORBIDDEN).send({
        error: 'Error publishing instance',
        details: forbiddenMessage,
      });
    }

    const categoriesArray = parseCategoriesArray(req.body.categories);

    await publishAssetToMarketplace(req, res, {
      baseUrl,
      imageBuffer: instance.document.content,
      fileName: `instance-${instanceId}.pdf`,
      metadata: {
        name: req.body.name,
        description: req.body.description,
        categories: categoriesArray,
        licence: req.body.licence,
        price: req.body.price,
      },
      resourceType: 'instance',
    });
  } catch (error) {
    handleControllerError(req, res, error, 'publishing instance', 'instance');
  }
};

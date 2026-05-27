// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { getPublishCategories as getPublishCategoriesService } from '@services/marketplace.service.js';
import { handleControllerError } from '../utils/errorUtils.js';

const FILE = 'marketplace.controller.ts';

export const getPublishCategories = async (
  req: FastifyRequest,
  res: FastifyReply
): Promise<void> => {
  req.raw.context!.file = FILE;
  req.raw.context!.function = 'getPublishCategories';

  try {    
    if (!process.env.MARKETPLACE_URL) {
      req.raw.context!.errorMessage = 'MARKETPLACE_URL not configured';
      return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
        error: 'Error fetching publish categories',
        details: 'Marketplace service not configured',
      });
    }

    const baseUrl = process.env.MARKETPLACE_URL.replace(/\/$/, '');
    const url = `${baseUrl}/categories`;
    const categories = await getPublishCategoriesService(url);

    return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send(categories);
  } catch (error) {
    handleControllerError(req, res, error, 'fetching publish categories');
  }
};

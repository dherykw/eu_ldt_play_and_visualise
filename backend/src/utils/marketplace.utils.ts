// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { uploadAndPublishAsset } from '@services/marketplace.service.js';

export const validateMarketplaceConfig = (
  req: FastifyRequest,
  res: FastifyReply,
  resourceType: string
): string | null => {
  if (!process.env.MARKETPLACE_URL) {
    req.raw.context!.errorMessage = 'MARKETPLACE_URL not configured';
    res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: `Error publishing ${resourceType}`,
      details: 'Marketplace service not configured',
    });
    return null;
  }
  return process.env.MARKETPLACE_URL;
};

export const parseCategoriesArray = (categories: string | string[]): string[] => {
  if (Array.isArray(categories)) {
    return categories;
  }
  
  try {
    return JSON.parse(categories);
  } catch {
    return categories.split(',').map(c => c.trim());
  }
};

export const publishAssetToMarketplace = async (
  req: FastifyRequest,
  res: FastifyReply,
  options: {
    baseUrl: string;
    imageBuffer: Buffer;
    fileName: string;
    metadata: {
      name: string;
      description: string;
      categories: string[];
      licence: string;
      price?: number;
    };
    resourceType: string;
  }
): Promise<FastifyReply | void> => {
  const baseUrl = options.baseUrl.replace(/\/$/, '');
  
  const result = await uploadAndPublishAsset(
    baseUrl,
    options.imageBuffer,
    options.fileName,
    options.metadata
  );

  if (result.errors.length > 0) {
    req.raw.context!.errorMessage = `Publish failed: ${result.errors.join(', ')}`;
    return res.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: `Error publishing ${options.resourceType}`,
      details: result.errors,
    });
  }

  return res.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
    message: `${options.resourceType.charAt(0).toUpperCase() + options.resourceType.slice(1)} published successfully`,
  });
};

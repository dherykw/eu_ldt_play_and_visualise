// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  parseCategoriesArray,
  publishAssetToMarketplace,
  validateMarketplaceConfig,
} from '../../../src/utils/marketplace.utils';
import { uploadAndPublishAsset } from '../../../src/services/marketplace.service';

vi.mock('../../../src/services/marketplace.service', () => ({
  uploadAndPublishAsset: vi.fn(),
}));

describe('marketplace.utils', () => {
  let mockRequest: Partial<FastifyRequest> & {
    raw: { context: Record<string, any> };
  };
  let mockReply: FastifyReply;

  beforeEach(() => {
    mockRequest = {
      raw: { context: {} } as any,
    };

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  describe('parseCategoriesArray', () => {
    it('should return array when input is already an array', () => {
      const input = ['cat1', 'cat2', 'cat3'];
      const result = parseCategoriesArray(input);

      expect(result).toEqual(['cat1', 'cat2', 'cat3']);
    });

    it('should parse JSON string into array', () => {
      const input = '["category1", "category2", "category3"]';
      const result = parseCategoriesArray(input);

      expect(result).toEqual(['category1', 'category2', 'category3']);
    });

    it('should parse comma-separated string into array with trimmed values', () => {
      const input = 'category1, category2, category3';
      const result = parseCategoriesArray(input);

      expect(result).toEqual(['category1', 'category2', 'category3']);
    });
  });

  describe('validateMarketplaceConfig', () => {
    it('should return baseUrl when MARKETPLACE_URL is configured', () => {
      vi.stubEnv('MARKETPLACE_URL', 'https://marketplace.example.com');

      const result = validateMarketplaceConfig(
        mockRequest as FastifyRequest,
        mockReply,
        'plot'
      );

      expect(result).toBe('https://marketplace.example.com');
    });

    it('should return null and send error when MARKETPLACE_URL is not configured', () => {
      vi.stubEnv('MARKETPLACE_URL', undefined);

      const result = validateMarketplaceConfig(
        mockRequest as FastifyRequest,
        mockReply,
        'map'
      );

      expect(result).toBe(null);
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing map',
        details: 'Marketplace service not configured',
      });
    });
  });

  describe('publishAssetToMarketplace', () => {
    const imageBuffer = Buffer.from('test-image');
    const assetOptions = {
      baseUrl: 'https://marketplace.example.com/',
      imageBuffer,
      fileName: 'test.png',
      metadata: {
        name: 'Test Asset',
        description: 'Test description',
        categories: ['cat1'],
        licence: 'EUPL-1.2',
      },
      resourceType: 'plot',
    };

    it('should publish asset successfully and return 200', async () => {
      vi.mocked(uploadAndPublishAsset).mockResolvedValue({
        data: { id: 'asset-123', status: 'published' },
        errors: [],
      });

      await publishAssetToMarketplace(mockRequest as FastifyRequest, mockReply, assetOptions);

      expect(uploadAndPublishAsset).toHaveBeenCalledWith(
        'https://marketplace.example.com',
        imageBuffer,
        'test.png',
        assetOptions.metadata
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Plot published successfully',
      });
    });

    it('should return 500 when upload fails with errors', async () => {
      vi.mocked(uploadAndPublishAsset).mockResolvedValue({
        data: null,
        errors: ['Upload failed', 'Invalid metadata'],
      });

      await publishAssetToMarketplace(mockRequest as FastifyRequest, mockReply, {
        ...assetOptions,
        resourceType: 'map',
      });

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing map',
        details: ['Upload failed', 'Invalid metadata'],
      });
    });
  });
});

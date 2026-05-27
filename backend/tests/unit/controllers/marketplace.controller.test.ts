// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublishCategories } from '../../../src/controllers/marketplace.controller';
import { getPublishCategories as getPublishCategoriesService } from '../../../src/services/marketplace.service';

vi.mock('../../../src/services/marketplace.service', () => ({
  getPublishCategories: vi.fn(),
}));

describe('marketplace.controller', () => {
  let mockReply: FastifyReply;
  let mockRequest: Partial<FastifyRequest> & {
    raw: { context: Record<string, any> };
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockRequest = {
      raw: {
        context: {},
      } as any,
    };

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      code: vi.fn().mockReturnThis(),
      header: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('getPublishCategories', () => {
    it('should return 200 with categories when service returns data successfully', async () => {
      const mockCategories = [
        { id: '1', name: 'Category 1', description: 'Description 1' },
        { id: '2', name: 'Category 2', description: 'Description 2' },
      ];

      vi.stubEnv('MARKETPLACE_URL', 'https://marketplace.example.com');
      vi.mocked(getPublishCategoriesService).mockResolvedValue(mockCategories);

      await getPublishCategories(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockCategories);
    });

    it('should return 500 when MARKETPLACE_URL is not configured', async () => {
      vi.stubEnv('MARKETPLACE_URL', '');

      await getPublishCategories(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.errorMessage).toBe('MARKETPLACE_URL not configured');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching publish categories',
        details: 'Marketplace service not configured',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      vi.stubEnv('MARKETPLACE_URL', 'https://marketplace.example.com');
      vi.mocked(getPublishCategoriesService).mockRejectedValue(
        new Error('Service error')
      );

      await getPublishCategories(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching publish categories',
      });
    });
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { 
  getPublishCategories, 
  publishMap 
} from '../../../src/controllers/map.controller';
import { 
  getPublishCategories as getPublishCategoriesService,
  uploadAndPublishAsset,
} from '../../../src/services/marketplace.service';
import { exportMapAsImage } from '../../../src/services/mapExport.service';
import { 
  getMapByIdService,
  hasReportsActions,
} from '../../../src/services/map.service';
import { authProvider } from '../../../src/providers/provider-resolver';
import { MapScope } from '../../../src/types/map.types';
import { Roles } from '../../../src/types/roles.enum';

vi.mock('../../../src/services/marketplace.service', () => ({
  getPublishCategories: vi.fn(),
  uploadAndPublishAsset: vi.fn(),
}));

vi.mock('../../../src/services/mapExport.service', () => ({
  exportMapAsImage: vi.fn(),
}));

vi.mock('../../../src/services/map.service', () => ({
  getMapByIdService: vi.fn(),
  hasReportsActions: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

const FAKE_TOKEN = `fake-token-${Date.now()}`;

describe('map.controller - publish', () => {
  let mockReply: FastifyReply;
  let mockRequest: Partial<FastifyRequest> & {
    raw: { context: Record<string, any> };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(hasReportsActions).mockResolvedValue(true);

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

  describe('publishMap', () => {
    const mapId = '123e4567-e89b-12d3-a456-426614174000';
    const userId = '123e4567-e89b-12d3-a456-426614175000';

    const mockMapData = {
      id: mapId,
      name: 'Test Map',
      owner: userId,
      scope: MapScope.PUBLIC,
      description: 'Test description',
      style_url: 'http://example.com/style.json',
      map_image: '',
      layers: [],
      plots: [],
      municipalities: [],
      actions: {
        readOnly: false,
        reports: true,
      },
    };

    const mockExportData = {
      format: 'png',
      width: 1024,
      height: 768,
      legend: true,
      layers: [],
    };

    const mockImageBuffer = Buffer.from('fake-image-data');

    beforeEach(() => {
      vi.stubEnv('MARKETPLACE_URL', 'https://marketplace.example.com');
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.TECHNICIAN],
      });
      vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
      vi.mocked(exportMapAsImage).mockResolvedValue(mockImageBuffer);
    });

    it('should return 200 with success message when map is published successfully', async () => {
      const mockBody = {
        name: 'Published Map',
        description: 'Map description',
        categories: ['category1', 'category2'],
        licence: 'EUPL-1.2',
        price: 0,
      };

      (mockRequest as any).params = { mapId };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      vi.mocked(uploadAndPublishAsset).mockResolvedValue({
        data: { id: 'asset-123', status: 'published' },
        errors: [],
      });

      await publishMap(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Map published successfully',
      });
      expect(uploadAndPublishAsset).toHaveBeenCalledWith(
        'https://marketplace.example.com',
        mockImageBuffer,
        `maps/map-${mapId}.png`,
        {
          name: 'Published Map',
          description: 'Map description',
          categories: ['category1', 'category2'],
          licence: 'EUPL-1.2',
          price: 0,
        }
      );
    });

    it('should parse categories from JSON string when provided as string', async () => {
      const mockBody = {
        name: 'Published Map',
        description: 'Map description',
        categories: '["category1", "category2", "category3"]',
        licence: 'EUPL-1.2',
        price: 0,
      };

      (mockRequest as any).params = { mapId };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      vi.mocked(uploadAndPublishAsset).mockResolvedValue({
        data: { id: 'asset-123', status: 'published' },
        errors: [],
      });

      await publishMap(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Map published successfully',
      });
      expect(uploadAndPublishAsset).toHaveBeenCalledWith(
        'https://marketplace.example.com',
        mockImageBuffer,
        `maps/map-${mapId}.png`,
        {
          name: 'Published Map',
          description: 'Map description',
          categories: ['category1', 'category2', 'category3'],
          licence: 'EUPL-1.2',
          price: 0,
        }
      );
    });

    it('should parse categories from comma-separated string when JSON parse fails', async () => {
      const mockBody = {
        name: 'Published Map',
        description: 'Map description',
        categories: 'category1, category2, category3',
        licence: 'EUPL-1.2',
        price: 0,
      };

      (mockRequest as any).params = { mapId };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      vi.mocked(uploadAndPublishAsset).mockResolvedValue({
        data: { id: 'asset-123', status: 'published' },
        errors: [],
      });

      await publishMap(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Map published successfully',
      });
      expect(uploadAndPublishAsset).toHaveBeenCalledWith(
        'https://marketplace.example.com',
        mockImageBuffer,
        `maps/map-${mapId}.png`,
        {
          name: 'Published Map',
          description: 'Map description',
          categories: ['category1', 'category2', 'category3'],
          licence: 'EUPL-1.2',
          price: 0,
        }
      );
    });

    it('should return 500 when MARKETPLACE_URL is not configured', async () => {
      vi.stubEnv('MARKETPLACE_URL', '');

      const mockBody = {
        name: 'Published Map',
        description: 'Map description',
        categories: ['category1', 'category2'],
        licence: 'EUPL-1.2',
        price: 0,
      };

      (mockRequest as any).params = { mapId };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      await publishMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.errorMessage).toBe('MARKETPLACE_URL not configured');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing map',
        details: 'Marketplace service not configured',
      });
    });

    it('should return early when user does not have write access to map', async () => {
      const mockMapDataReadOnly = {
        ...mockMapData,
        owner: 'different-owner-id',
        actions: {
          readOnly: true,
          reports: true,
        },
      };

      const mockBody = {
        name: 'Published Map',
        description: 'Map description',
        categories: ['category1', 'category2'],
        licence: 'EUPL-1.2',
        price: 0,
      };

      (mockRequest as any).params = { mapId };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: userId },
        roles: [Roles.USER],
      });
      vi.mocked(getMapByIdService).mockResolvedValue(mockMapDataReadOnly as any);

      await publishMap(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching map',
        details: 'You do not have permission to access this map',
      });
      expect(uploadAndPublishAsset).not.toHaveBeenCalled();
    });

    it('should return 500 when publish service returns errors', async () => {
      const mockBody = {
        name: 'Published Map',
        description: 'Map description',
        categories: ['category1', 'category2'],
        licence: 'EUPL-1.2',
        price: 0,
      };

      (mockRequest as any).params = { mapId };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      vi.mocked(uploadAndPublishAsset).mockResolvedValue({
        data: null,
        errors: ['Upload failed', 'Invalid file format'],
      });

      await publishMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.errorMessage).toBe('Publish failed: Upload failed, Invalid file format');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing map',
        details: ['Upload failed', 'Invalid file format'],
      });
    });

    it('should return 500 for unexpected errors during publish', async () => {
      const mockBody = {
        name: 'Published Map',
        description: 'Map description',
        categories: ['category1', 'category2'],
        licence: 'EUPL-1.2',
        price: 0,
      };

      (mockRequest as any).params = { mapId };
      (mockRequest as any).body = mockBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      vi.mocked(uploadAndPublishAsset).mockRejectedValue(
        new Error('Network error')
      );

      await publishMap(mockRequest as any, mockReply);

      expect(mockRequest.raw.context.errorMessage).toBeDefined();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing map',
      });
    });
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { publishPlot } from '../../../src/controllers/plot.controller';
import { Plot } from '../../../src/models/plot.model';
import { exportPlotAsImageService } from '../../../src/services/plotExport.service';
import { getMapsUsingPlot } from '../../../src/services/plot.service';
import { uploadAndPublishAsset } from '../../../src/services/marketplace.service';
import { authProvider } from '../../../src/providers/provider-resolver';
import { Roles } from '../../../src/types/roles.enum';

vi.mock('../../../src/models/plot.model', () => ({
  Plot: {
    findByPk: vi.fn(),
  },
}));

vi.mock('../../../src/services/plotExport.service', () => ({
  exportPlotAsImageService: vi.fn(),
}));

vi.mock('../../../src/services/plot.service', () => ({
  getMapsUsingPlot: vi.fn(),
}));

vi.mock('../../../src/services/marketplace.service', () => ({
  uploadAndPublishAsset: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

const FAKE_TOKEN = `fake-token-${Date.now()}`;

describe('plot.controller - publish', () => {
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

  describe('publishPlot', () => {
    const plotId = '123e4567-e89b-12d3-a456-426614174001';
    const dataLayerId = '123e4567-e89b-12d3-a456-426614174000';
    const userId = '123e4567-e89b-12d3-a456-426614175000';

    const mockPlotData = {
      id: plotId,
      dataValues: {
        id: plotId,
        data_layer_id: dataLayerId,
        name: 'Test Plot',
        plot_type: 'BAR_DIAGRAM',
        owner_id: userId,
        configuration: {},
      },
    };

    const mockExportData = {
      format: 'png',
      width: 1024,
      height: 768,
      legend: true,
      layers: [dataLayerId],
    };

    const mockImageBuffer = Buffer.from('fake-image-data');

    const mockMapData = {
      id: 'map-123',
      owner: userId,
    };

    const mockPublishBody = {
      name: 'Published Plot',
      description: 'Plot description',
      categories: 'category1, category2',
      licence: 'EUPL-1.2',
      price: 0,
    };

    beforeEach(() => {
      vi.stubEnv('MARKETPLACE_URL', 'https://marketplace.example.com');
      vi.mocked(Plot.findByPk).mockResolvedValue(mockPlotData as any);
      vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);
      vi.mocked(getMapsUsingPlot).mockResolvedValue([mockMapData] as any);
      vi.mocked(uploadAndPublishAsset).mockResolvedValue({
        data: { id: 'asset-123', status: 'published' },
        errors: [],
      });
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {
          sub: userId,
          resource_access: {},
        },
        roles: [Roles.ADMIN],
      });
    });

    it('should return 200 with success message when plot is published successfully', async () => {
      (mockRequest as any).params = { plotId };
      (mockRequest as any).body = mockPublishBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      await publishPlot(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        message: 'Plot published successfully',
      });
    });

    it('should return 500 when MARKETPLACE_URL is not configured', async () => {
      vi.stubEnv('MARKETPLACE_URL', undefined);

      (mockRequest as any).params = { plotId };
      (mockRequest as any).body = mockPublishBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      await publishPlot(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing plot',
        details: 'Marketplace service not configured',
      });
    });

    it('should return 400 when exportData is invalid', async () => {
      (mockRequest as any).params = { plotId };
      (mockRequest as any).body = mockPublishBody;
      (mockRequest as any).query = { exportData: 'invalid-json' };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      await publishPlot(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing plot',
        details: 'Invalid exportData query format',
      });
    });

    it('should return 400 when plot is not found', async () => {
      vi.mocked(Plot.findByPk).mockResolvedValue(null);

      (mockRequest as any).params = { plotId };
      (mockRequest as any).body = mockPublishBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      await publishPlot(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing plot',
        details: 'Plot not found',
      });
    });

    it('should return 403 when user does not have permission to publish the plot', async () => {
      const unauthorizedUserId = 'unauthorized-user-id';
      
      vi.mocked(Plot.findByPk).mockResolvedValue(mockPlotData as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {
          sub: unauthorizedUserId,
          resource_access: {},
        },
        roles: [Roles.USER],
      });

      (mockRequest as any).params = { plotId };
      (mockRequest as any).body = mockPublishBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      await publishPlot(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(403);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing plot',
        details: 'You do not have permission to publish this plot',
      });
    });

    it('should handle unexpected errors', async () => {
      const testError = new Error('Database connection failed');
      vi.mocked(Plot.findByPk).mockRejectedValue(testError);

      (mockRequest as any).params = { plotId };
      (mockRequest as any).body = mockPublishBody;
      (mockRequest as any).query = { exportData: JSON.stringify(mockExportData) };
      (mockRequest as any).cookies = { access_token: FAKE_TOKEN };

      await publishPlot(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error publishing plot',
      });
    });
  });
});

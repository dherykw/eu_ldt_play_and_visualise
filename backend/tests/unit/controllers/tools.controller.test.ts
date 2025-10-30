// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { FastifyRequest, FastifyReply } from 'fastify';
import '@fastify/cookie';

const mockToolsServiceGetTools = vi.fn();
vi.doMock('../../../src/services/tools.service.js', () => ({
  ToolsService: vi.fn(() => ({
    getTools: mockToolsServiceGetTools,
  })),
}));

describe('Tools Controller', () => {
  let mockRequest: Partial<FastifyRequest>;
  let mockReply: Partial<FastifyReply>;
  let mockSend: ReturnType<typeof vi.fn>;
  let mockCode: ReturnType<typeof vi.fn>;
  let getToolsController: typeof import('../../../src/controllers/tools.controller.js').getTools;

  beforeEach(async () => {
    mockSend = vi.fn();
    mockCode = vi.fn().mockReturnValue({ send: mockSend });
    mockReply = {
      code: mockCode,
    };
    mockRequest = {
      log: {
        warn: vi.fn(),
        error: vi.fn(),
      } as any,
      cookies: {},
      headers: {},
    };
    vi.clearAllMocks();
    mockToolsServiceGetTools.mockReset();
    const controllerModule = await import(
      '../../../src/controllers/tools.controller.js'
    );
    getToolsController = controllerModule.getTools;
  });

  describe('getTools', () => {
    it('should return false if toolsService.getTools returns false', async () => {
      mockToolsServiceGetTools.mockResolvedValue(false);

      await getToolsController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockCode).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(mockSend).toHaveBeenCalledWith(false);
    });

    it('should return tools data if toolsService.getTools returns data', async () => {
      const mockToolsData = { groups: [{ name: 'Test', applications: [] }] };
      mockToolsServiceGetTools.mockResolvedValue(mockToolsData);

      await getToolsController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockCode).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
      expect(mockSend).toHaveBeenCalledWith(mockToolsData);
    });
  });
});

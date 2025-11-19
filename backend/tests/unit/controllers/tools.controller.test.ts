// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FastifyRequest, FastifyReply } from 'fastify';
import '@fastify/cookie';

describe('Tools Controller', () => {
  let mockRequest: Partial<FastifyRequest>;
  let mockReply: Partial<FastifyReply>;
  let mockSend: ReturnType<typeof vi.fn>;
  let getToolsController: typeof import('../../../src/controllers/tools.controller.js').getTools;

  beforeEach(async () => {
    mockSend = vi.fn(function mockSendImpl(this: any) {
      return this;
    });
    mockReply = {
      code(this: any) {
        return this;
      },
      send: mockSend as any,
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

    vi.spyOn(
      (await import('../../../src/services/tools.service')).ToolsService
        .prototype,
      'getTools'
    );
    const controllerModule = await import(
      '../../../src/controllers/tools.controller.js'
    );
    getToolsController = controllerModule.getTools;
  });

  describe('getTools', () => {
    it('should return false if toolsService.getTools returns false', async () => {
      const getToolsMock = (await import('../../../src/services/tools.service'))
        .ToolsService.prototype.getTools as any;
      getToolsMock.mockResolvedValue(false);

      await getToolsController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockSend).toHaveBeenCalledWith(false);
    });

    it('should return tools data if toolsService.getTools returns data', async () => {
      const mockToolsData = { groups: [{ name: 'Test', applications: [] }] };
      const getToolsMock = (await import('../../../src/services/tools.service'))
        .ToolsService.prototype.getTools as any;
      getToolsMock.mockResolvedValue(mockToolsData);

      await getToolsController(
        mockRequest as FastifyRequest,
        mockReply as FastifyReply
      );

      expect(mockSend).toHaveBeenCalledWith(mockToolsData);
    });
  });
});

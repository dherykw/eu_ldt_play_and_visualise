// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToolsService } from '../../../src/services/tools.service.js';
import { authProvider } from '../../../src/providers/provider-resolver.js';
import '@fastify/cookie';

vi.mock('../../../src/providers/provider-resolver.js');
vi.stubGlobal('fetch', vi.fn());

describe('ToolsService', () => {
  const MOCK_ACCESS_TOKEN = `mock_access_token_${Date.now()}`;
  let toolsService: ToolsService;
  let mockRequest: Partial<FastifyRequest>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    process.env.TOOLS_LIST_API = 'http://mock-tools-api.com';
    toolsService = new ToolsService();

    mockRequest = {
      log: {
        info: vi.fn(),
        child: vi.fn().mockReturnThis(),
        level: 'info',
        fatal: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
        trace: vi.fn(),
        silent: vi.fn().mockReturnValue(false),
      },
      cookies: {
        access_token: MOCK_ACCESS_TOKEN,
      },
      headers: {
        cookie: `access_token=${MOCK_ACCESS_TOKEN}; id_token=mock_id_token`,
      },
    };
  });

  describe('getTools', () => {
    it('should return false if TOOLS_LIST_API is not set', async () => {
      process.env.TOOLS_LIST_API = '';
      toolsService = new ToolsService();

      const result = await toolsService.getTools(mockRequest as FastifyRequest);

      expect(result).toBe(false);
    });

    it('should return false if access token is missing', async () => {
      mockRequest.cookies = {};
      mockRequest.headers = {};

      const result = await toolsService.getTools(mockRequest as FastifyRequest);

      expect(result).toBe(false);
    });

    it('should return false if user has no roles', async () => {
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {},
        roles: [],
      });

      const result = await toolsService.getTools(mockRequest as FastifyRequest);

      expect(result).toBe(false);
    });

    it('should return false if fetching user roles fails', async () => {
      vi.mocked(authProvider.getUserInfo).mockRejectedValue(
        new Error('Auth error')
      );

      const result = await toolsService.getTools(mockRequest as FastifyRequest);

      expect(result).toBe(false);
    });

    it('should return tools data if API call is successful and user has roles', async () => {
      const mockToolsData = { groups: [{ name: 'Test', applications: [] }] };
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {},
        roles: ['admin'],
      });
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockToolsData),
      } as Response);

      const result = await toolsService.getTools(mockRequest as FastifyRequest);

      expect(result).toEqual(mockToolsData);
      expect(fetch).toHaveBeenCalledWith('http://mock-tools-api.com', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${MOCK_ACCESS_TOKEN}`,
          Cookie: `access_token=${MOCK_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });
    });

    it('should return false if API call fails', async () => {
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {},
        roles: ['admin'],
      });
      vi.mocked(fetch).mockResolvedValue({
        ok: false,
        status: 500,
      } as Response);

      const result = await toolsService.getTools(mockRequest as FastifyRequest);

      expect(result).toBe(false);
    });

    it('should return false if API call throws an error', async () => {
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: {},
        roles: ['admin'],
      });
      vi.mocked(fetch).mockRejectedValue(new Error('Network error'));

      const result = await toolsService.getTools(mockRequest as FastifyRequest);

      expect(result).toBe(false);
    });
  });
});

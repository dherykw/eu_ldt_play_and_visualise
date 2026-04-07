// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyInstance } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { registerPlugins } from '../../../src/plugins/index.js';
import * as logger from '../../../src/plugins/logging/logger.js';
import * as providerResolver from '../../../src/providers/provider-resolver.js';
import { Roles } from '../../../src/types/roles.enum.js';

const setupSwaggerAuthTest = async (userRoles: string[]) => {
  const mockLoginUrl = 'https://localhost/login';
  let swaggerOnRequestHook: any = null;

  const mockSwaggerInstance = {
    addHook: vi.fn((hookName, handler) => {
      swaggerOnRequestHook = handler;
    }),
    register: vi.fn(),
  };

  const registeredPlugins: any[] = [];

  const mockServer = {
    register: vi.fn(async (plugin: any) => {
      registeredPlugins.push(plugin);
    }),
    addHook: vi.fn(),
    setErrorHandler: vi.fn(),
  } as unknown as FastifyInstance;

  vi.spyOn(logger, 'setupMorganLogger').mockImplementation(() => {});
  vi.spyOn(providerResolver, 'authProvider', 'get').mockReturnValue({
    getLoginUrl: vi.fn().mockResolvedValue(mockLoginUrl),
    getUserInfo: vi.fn().mockResolvedValue({ roles: userRoles }),
  } as any);

  await registerPlugins(mockServer);

  const swaggerPlugin = registeredPlugins[registeredPlugins.length - 2];
  await swaggerPlugin(mockSwaggerInstance);

  return { swaggerOnRequestHook, mockLoginUrl };
};

describe('registerPlugins', () => {
  it('should register all plugins', async () => {
    const mockServer = {
      register: vi.fn(),
      addHook: vi.fn(),
      setErrorHandler: vi.fn(),
    } as unknown as FastifyInstance;

    vi.spyOn(logger, 'setupMorganLogger').mockImplementation(() => {});

    await registerPlugins(mockServer);

    expect(mockServer.register).toHaveBeenCalledTimes(6);
    expect(logger.setupMorganLogger).toHaveBeenCalledTimes(1);
    expect(logger.setupMorganLogger).toHaveBeenCalledWith(mockServer);
  });

  it('should handle non-validation errors by sending the error', async () => {
    const mockReply = {
      send: vi.fn(),
    };

    const mockRequest = {
      raw: {},
    };

    const mockError = {
      statusCode: 500,
      message: 'Internal Server Error',
    };

    const mockServer = {
      register: vi.fn(),
      addHook: vi.fn(),
      setErrorHandler: vi.fn(),
    } as unknown as FastifyInstance;

    vi.spyOn(logger, 'setupMorganLogger').mockImplementation(() => {});

    await registerPlugins(mockServer);

    const errorHandler = (mockServer.setErrorHandler as any).mock.calls[0][0];
    errorHandler(mockError, mockRequest, mockReply);

    expect(mockReply.send).toHaveBeenCalledWith(mockError);
  });

  it('should handle validation errors with 400 status', async () => {
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };

    const mockRequest = {
      raw: {} as any,
    };

    const mockError = {
      validation: [{ message: 'field is required', dataPath: '/field' }],
    };

    const mockServer = {
      register: vi.fn(),
      addHook: vi.fn(),
      setErrorHandler: vi.fn(),
    } as unknown as FastifyInstance;

    vi.spyOn(logger, 'setupMorganLogger').mockImplementation(() => {});

    await registerPlugins(mockServer);

    const errorHandler = (mockServer.setErrorHandler as any).mock.calls[0][0];
    errorHandler(mockError, mockRequest, mockReply);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      error: 'Invalid attributes',
    });
    expect(mockRequest.raw.context?.errorMessage).toBe(
      JSON.stringify(mockError.validation)
    );
  });

  it('should set access_token when token is reassembled from chunks', async () => {
    const mockServer = {
      register: vi.fn(),
      addHook: vi.fn(),
      setErrorHandler: vi.fn(),
    } as unknown as FastifyInstance;

    vi.spyOn(logger, 'setupMorganLogger').mockImplementation(() => {});

    await registerPlugins(mockServer);

    const onRequestHook = (mockServer.addHook as any).mock.calls.find(
      (call: any) => call[0] === 'onRequest'
    )[1];

    const mockRequest = {
      cookies: {
        access_token_count: '3',
        access_token_0: 'part1',
        access_token_1: 'part2',
        access_token_2: 'part3',
      } as any,
    };

    await onRequestHook(mockRequest);

    expect(mockRequest.cookies.access_token).toBe('part1part2part3');
  });

  it('should not modify access_token when already present', async () => {
    const mockServer = {
      register: vi.fn(),
      addHook: vi.fn(),
      setErrorHandler: vi.fn(),
    } as unknown as FastifyInstance;

    vi.spyOn(logger, 'setupMorganLogger').mockImplementation(() => {});

    await registerPlugins(mockServer);

    const onRequestHook = (mockServer.addHook as any).mock.calls.find(
      (call: any) => call[0] === 'onRequest'
    )[1];

    const existingToken = `existing-token-${Date.now()}`;
    const mockRequest = {
      cookies: {
        access_token: existingToken,
      } as any,
    };

    await onRequestHook(mockRequest);

    expect(mockRequest.cookies.access_token).toBe(existingToken);
  });

  it('should set X-Content-Type-Options header to nosniff', async () => {
    const mockServer = {
      register: vi.fn(),
      addHook: vi.fn(),
      setErrorHandler: vi.fn(),
    } as unknown as FastifyInstance;

    vi.spyOn(logger, 'setupMorganLogger').mockImplementation(() => {});

    await registerPlugins(mockServer);

    const onSendHook = (mockServer.addHook as any).mock.calls.find(
      (call: any) => call[0] === 'onSend'
    )[1];

    const mockRequest = {};
    const mockReply = {
      header: vi.fn(),
    };

    await onSendHook(mockRequest, mockReply);

    expect(mockReply.header).toHaveBeenCalledWith(
      'X-Content-Type-Options',
      'nosniff'
    );
  });

  it('should redirect to login when USER tries to access swagger', async () => {
    const { swaggerOnRequestHook, mockLoginUrl } = await setupSwaggerAuthTest([
      Roles.USER,
    ]);

    const mockRequest = {
      cookies: { access_token: `mock-token-${Date.now()}` },
    };
    const mockReply = { redirect: vi.fn() };

    await swaggerOnRequestHook(mockRequest, mockReply);

    expect(mockReply.redirect).toHaveBeenCalledWith(mockLoginUrl);
  });

  it.each([Roles.TECHNICIAN, Roles.ADMIN])(
    'should allow %s to access swagger',
    async (role) => {
      const { swaggerOnRequestHook } = await setupSwaggerAuthTest([role]);

      const mockRequest = {
        cookies: { access_token: `mock-token-${Date.now()}` },
      };
      const mockReply = { redirect: vi.fn() };

      await swaggerOnRequestHook(mockRequest, mockReply);

      expect(mockReply.redirect).not.toHaveBeenCalled();
    }
  );
});

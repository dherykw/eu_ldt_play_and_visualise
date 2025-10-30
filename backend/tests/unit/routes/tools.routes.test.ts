// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import { toolsRoutes } from '../../../src/routes/tools.routes.js';
import { getTools } from '../../../src/controllers/tools.controller.js';

vi.mock('../../../src/controllers/tools.controller.js', () => ({
  getTools: vi.fn(),
}));

describe('toolsRoutes', () => {
  let mockServer: FastifyInstance;

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = {
      get: vi.fn(),
    } as unknown as FastifyInstance;
  });

  it('should register the /getTools GET route with the correct schema and handler', async () => {
    await toolsRoutes(mockServer);

    expect(mockServer.get).toHaveBeenCalledTimes(1);
    expect(mockServer.get).toHaveBeenCalledWith(
      '/getTools',
      expect.objectContaining({
        schema: expect.any(Object),
      }),
      expect.any(Function)
    );

    const handler = (mockServer.get as Mock).mock.calls[0][2] as (
      request: FastifyRequest,
      reply: FastifyReply
    ) => void;
    const mockRequest = {} as FastifyRequest;
    const mockReply = {} as FastifyReply;
    handler(mockRequest, mockReply);

    expect(getTools).toHaveBeenCalledTimes(1);
    expect(getTools).toHaveBeenCalledWith(mockRequest, mockReply);
  });
});

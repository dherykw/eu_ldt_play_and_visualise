import { FastifyInstance } from 'fastify';
import { vi, describe, it, expect } from 'vitest';
import { registerRoutes } from '../../../src/routes/index.js';

describe('registerRoutes', () => {
  it('should register all routes with the /api prefix', async () => {
    const mockServer = {
      register: vi.fn(),
    } as unknown as FastifyInstance;

    await registerRoutes(mockServer);

    expect(mockServer.register).toHaveBeenCalledTimes(12);
    expect(mockServer.register).toHaveBeenCalledWith(expect.any(Function), {
      prefix: '/api',
    });
  });
});

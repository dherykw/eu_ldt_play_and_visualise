// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { FastifyInstance } from 'fastify';
import { vi, describe, it, expect } from 'vitest';
import { registerRoutes } from '../../../src/routes/index.js';

vi.mock('@maplibre/maplibre-gl-native', () => {
  const mockMapInstance = {
    load: vi.fn((style, callback) => callback(null)),
    addSource: vi.fn(),
    addLayer: vi.fn(),
    render: vi.fn((options, callback) =>
      callback(null, Buffer.from('mocked-pixel-data'))
    ),
    release: vi.fn(),
  };
  return {
    default: {
      Map: vi.fn(() => mockMapInstance),
    },
    Map: vi.fn(() => mockMapInstance),
  };
});

describe('registerRoutes', () => {
  it('should register all routes with the /api prefix', async () => {
    const mockServer = {
      register: vi.fn(),
    } as unknown as FastifyInstance;

    await registerRoutes(mockServer);

    expect(mockServer.register).toHaveBeenCalledTimes(15);
    expect(mockServer.register).toHaveBeenCalledWith(expect.any(Function), {
      prefix: '/api',
    });
  });
});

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
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FastifyInstance } from 'fastify';
import { registerRoutes } from '../../../src/routes/index.js';
import { authRoutes } from '../../../src/routes/auth.routes.js';
import { healthCheckRoutes } from '../../../src/routes/health-check.routes.js';
import { municipalitiesRoutes } from '../../../src/routes/municipality.routes.js';
import { CookiesPolicyRoutes } from '../../../src/routes/cookies-policy.routes.js';
import { CookiesRoutes } from '../../../src/routes/cookies.routes.js';
import { datasourceRoutes } from '../../../src/routes/datasource.routes.js';
import { assetsRoutes } from '../../../src/routes/asset.routes.js';
import { dataLayerRoutes } from '../../../src/routes/dataLayer.routes.js';
import { plotRoutes } from '../../../src/routes/plot.routes.js';
import { toolsRoutes } from '../../../src/routes/tools.routes.js';
import { mapRoutes } from '../../../src/routes/map.routes.js';
import { marketplaceRoutes } from '../../../src/routes/marketplace.routes.js';
import { notificationsRoutes } from '../../../src/routes/notifications.routes.js';
import { reportRoutes } from '../../../src/routes/report.routes.js';
import { instanceRoutes } from '../../../src/routes/instance.routes.js';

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
  let mockServer: FastifyInstance;
  const mockRegister = vi.fn();

  beforeEach(() => {
    mockRegister.mockClear();
    mockServer = {
      register: mockRegister,
    } as unknown as FastifyInstance;
  });

  it('should register all routes with the /api prefix', async () => {
    await registerRoutes(mockServer);

    const expectedRoutes = [
      authRoutes,
      healthCheckRoutes,
      municipalitiesRoutes,
      CookiesPolicyRoutes,
      CookiesRoutes,
      datasourceRoutes,
      assetsRoutes,
      dataLayerRoutes,
      plotRoutes,
      toolsRoutes,
      mapRoutes,
      marketplaceRoutes,
      reportRoutes,
      instanceRoutes,
      notificationsRoutes,
    ];

    expect(mockRegister).toHaveBeenCalledTimes(expectedRoutes.length);

    expectedRoutes.forEach((route) => {
      expect(mockRegister).toHaveBeenCalledWith(route, { prefix: '/api' });
    });
  });
});

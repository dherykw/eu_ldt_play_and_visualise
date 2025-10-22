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
import { notificationsRoutes } from '../../../src/routes/notifications.routes.js';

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
      notificationsRoutes,
    ];

    expect(mockRegister).toHaveBeenCalledTimes(expectedRoutes.length);

    expectedRoutes.forEach((route) => {
      expect(mockRegister).toHaveBeenCalledWith(route, { prefix: '/api' });
    });
  });
});

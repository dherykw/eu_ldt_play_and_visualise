// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import { FastifyInstance } from 'fastify';
import { assetsRoutes } from './asset.routes.js';
import { authRoutes } from './auth.routes.js';
import { CookiesPolicyRoutes } from './cookies-policy.routes.js';
import { CookiesRoutes } from './cookies.routes.js';
import { dataLayerRoutes } from './dataLayer.routes.js';
import { datasourceRoutes } from './datasource.routes.js';
import { healthCheckRoutes } from './health-check.routes.js';
import { instanceRoutes } from './instance.routes.js';
import { mapRoutes } from './map.routes.js';
import { marketplaceRoutes } from './marketplace.routes.js';
import { municipalitiesRoutes } from './municipality.routes.js';
import { notificationsRoutes } from './notifications.routes.js';
import { plotRoutes } from './plot.routes.js';
import { reportRoutes } from './report.routes.js';
import { toolsRoutes } from './tools.routes.js';

export async function registerRoutes(server: FastifyInstance) {
  const routes = [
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

  routes.forEach((route) => {
    server.register(route, { prefix: '/api' });
  });
}

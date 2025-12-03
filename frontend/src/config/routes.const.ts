// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Crumb } from './interfaces';

// Application Route Definitions
export const APP_ROUTES = {
  DATASOURCES: '/datasources',
  MUNICIPALITIES: '/municipalities',
  DATALAYERS: '/dataLayers',
  MAPS: '/maps',
  MAPS_VISUALISATION: '/maps_visualisation',
  PLOTS: '/plots',
  REPORTS: '/maps_visualisation/:mapId/reports',
} as const; // 'as const' for literal type inference

export const ACCESS_PERMISSIONS = {
  ADMIN: 'Admin',
  TECHNICIAN: 'Technician',
  USER: 'User',
} as const;

// Common/Base Breadcrumb Item Definitions
export const BREADCRUMBS = {
  DATASOURCES: {
    label: 'domains.dataSources.home',
    path: APP_ROUTES.DATASOURCES,
  },
  MUNICIPALITIES: {
    label: 'domains.municipalities.home',
    path: APP_ROUTES.MUNICIPALITIES,
  },
  DATALAYERS: {
    label: 'domains.dataLayers.home',
    path: APP_ROUTES.DATALAYERS,
  },
  MAPS: {
    label: 'domains.maps.home',
    path: APP_ROUTES.MAPS,
  },
  PLOTS: {
    label: 'maps.plots',
    path: APP_ROUTES.PLOTS,
  },
  REPORTS: {
    label: 'domains.reports.home',
    path: APP_ROUTES.REPORTS,
  },
} satisfies Record<string, Crumb>;

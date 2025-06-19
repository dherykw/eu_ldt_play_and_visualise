import { Crumb } from './interfaces';

// Application Route Definitions
export const APP_ROUTES = {
  DATASOURCES: '/datasources',
  MUNICIPALITIES: '/municipalities',
} as const; // 'as const' for literal type inference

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
} satisfies Record<string, Crumb>;

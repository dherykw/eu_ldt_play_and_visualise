import { Crumb } from "./interfaces";

// Application Route Definitions
export const APP_ROUTES = {
  DATASOURCES: '/datasources',
} as const; // 'as const' for literal type inference

// Common/Base Breadcrumb Item Definitions
export const BREADCRUMBS = {
  DATASOURCES: {
    label: 'breadcrumb.datasources.home',
    path: APP_ROUTES.DATASOURCES,
  },
} as const satisfies Record<string, Crumb>; // 'as const' for literal keys, 'satisfies' for type checking

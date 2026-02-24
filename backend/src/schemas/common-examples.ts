// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */

export const commonErrorExamples = {
  unauthorized: {
    error: 'Authentication required',
  },
  notFound: {
    error: 'Not found',
    details: 'Resource not found',
  },
  validation: {
    error: 'Validation error',
    details: 'Invalid request data',
  },
  internalError: {
    error: 'Internal server error',
    details: 'An unexpected error occurred',
  },
  badRequest: {
    error: 'Bad request',
    details: 'Invalid parameter',
  },
};

export const commonForbiddenExamples = {
  exportMap: {
    error: 'Forbidden',
    details: 'No permission to export this map',
  },
  exportPlot: {
    error: 'Forbidden',
    details: 'No permission to export this plot',
  },
  accessFile: {
    error: 'Forbidden',
    details: 'No permission to access this file',
  },
};

export const commonConfigurationExample = {
  visibility: 'visible',
  opacity: '1.0',
};

export const commonUUIDs = {
  map: 'm1a2p3i4-d5e6-7890-abcd-ef1234567890',
  dataLayer: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
  dataSource: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
  plot: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
  municipality: 'c1i2t3y4-m5u6-7890-abcd-ef1234567890',
  layer: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
};

export const dataSourceExample = {
  id: commonUUIDs.dataSource,
  name: 'EU LDT Platform',
  attribution: 'Example attribution text',
  sourceConfiguration: {
    type: 'EU_LDT_DATA_PLATFORM',
    url: 'https://data.platform.eu',
    headers: [],
  },
  securityConfiguration: {
    type: 'EU_LDT_IDENTITY_MANAGEMENT',
    authServer: null,
    clientId: null,
    clientSecret: null,
    headers: [],
  },
};

export const dataLayerExample = {
  id: commonUUIDs.dataLayer,
  name: 'Traffic Flow Data',
  owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
  dataSource: {
    id: commonUUIDs.dataSource,
    name: 'EU LDT Platform',
  },
  type: 'REAL_TIME',
  configuration: {
    updateInterval: '30',
    dataFormat: 'json',
  },
};

export const mapLayerExample = {
  id: commonUUIDs.layer,
  layerId: commonUUIDs.dataLayer,
  configuration: commonConfigurationExample,
};

export const mapExample = {
  id: commonUUIDs.map,
  name: 'Traffic Analysis Map',
  scope: 'PUBLIC',
  layers: [mapLayerExample],
  plots: [],
  municipalities: [],
};

export const plotExample = {
  id: commonUUIDs.plot,
  name: 'Traffic Histogram',
  plotType: 'HISTOGRAM',
  associationType: 'DATALAYER',
  configuration: {
    xAxis: 'speed',
    yAxis: 'count',
    bins: '10',
  },
};

export const municipalityExample = {
  id: commonUUIDs.municipality,
  name: 'Barcelona',
  region: 'Catalonia',
  geographicalBoundary: {
    minLatitude: 41.32,
    minLongitude: 2.052,
    maxLatitude: 41.469,
    maxLongitude: 2.228,
  },
};

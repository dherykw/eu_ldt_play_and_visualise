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
  name: 'Pinkie',
  type: 'circle',
  unit: 'M',
  color: '{"default":"#000000ff","type":"FIX"}',
  height: '0',
  opacity: '100',
  beforeKey: '',
  visibility: 'true',
  interactive: 'false',
};

export const commonUUIDs = {
  map: 'm1a2p3i4-d5e6-7890-abcd-ef1234567890',
  dataLayer: 'l1a2y3e4-r5i6-7890-abcd-ef1234567890',
  dataSource: 'h7i8j9k0-l1m2-3456-nopq-r78901234567',
  plot: 'p1l2o3t4-i5d6-7890-abcd-ef1234567890',
  municipality: 'c1i2t3y4-m5u6-7890-abcd-ef1234567890',
  layer: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  owner: 'u1s2e3r4-i5d6-7890-abcd-ef1234567890',
  style_url: 'ea71e39a-39a6-4826-9f89-ddc09e6d0b8b',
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

export const municipalityExample = {
  id: commonUUIDs.municipality,
  name: 'Barcelona',
  region: 'Europe',
  geographicalBoundary: {
    minLatitude: 41.32,
    minLongitude: 2.052,
    maxLatitude: 41.469,
    maxLongitude: 2.228,
  },
};

export const mapLayerExample = {
  id: commonUUIDs.layer,
  layerId: commonUUIDs.dataLayer,
  configuration: commonConfigurationExample,
};

export const mapPlotExample = {
  id: '1c11c596-1e6c-4f23-ac30-ea30addb3810',
  configuration: {
    key: 'plot-1c11c596-1e6c-4f23-ac30-ea30addb3810',
    name: 'Duplicated_Plot',
    visibility: 'true',
    dataLayerId: 'c4586142-ebc1-4f93-aaff-6752b5884e1e',
  },
};

export const mapExample = [
  {
    id: commonUUIDs.map,
    name: 'Traffic Analysis Map',
    owner: commonUUIDs.owner,
    scope: 'PUBLIC',
    description:
      'A map showing traffic flow and congestion levels in major European cities',
    style_url: commonUUIDs.style_url,
    map_image: 'data:image/jpeg;base64,/9j/2wBDABQUFBQVF...',
    layers: [mapLayerExample],
    plots: [mapPlotExample],
    municipalities: [municipalityExample],
  },
];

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

export const selectItemExample = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  name: 'Example Name',
};

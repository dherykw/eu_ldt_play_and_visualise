// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { expect, test } from "@playwright/test";
import { baseURL, newApiContext } from "./utils/apiClient";

const TEST_NAME = "Test";
const TEST_DESCRIPTION = "Test Description";
const TEST_UUID = "5df7c296-4cb7-4e05-87a2-5b9da82af21b";

const MESSAGES = {
  DATA_SOURCE_NOT_FOUND: "Data source not found for the provided dataSourceId",
  DATA_SOURCE_ID_REQUIRED: "dataSourceId is required",
  DATA_LAYER_NOT_FOUND: "Data layer not found",
  DATA_LAYER_ID_REQUIRED: "dataLayerId is required",
  MAP_NOT_FOUND: "Map not found",
  RESOURCE_NOT_FOUND: "The requested resource was not found",
  MUNICIPALITY_NOT_FOUND: "Municipality not found",
  PLOT_OR_DATALAYER_NOT_FOUND: "Plot or DataLayer not found",
};

const ALL_UNDEFINED = {
  GET: undefined,
  POST: undefined,
  PUT: undefined,
  DELETE: undefined,
};

const ENDPOINT_MESSAGES = {
  ALL_UNDEFINED: {
    "with non-existent UUID": ALL_UNDEFINED,
    "with invalid UUID format": ALL_UNDEFINED,
    "with invalid string format": ALL_UNDEFINED,
  },
  MUNICIPALITIES: {
    "with non-existent UUID": {
      GET: MESSAGES.MUNICIPALITY_NOT_FOUND,
      DELETE: MESSAGES.MUNICIPALITY_NOT_FOUND,
    },
    "with invalid UUID format": {
      GET: MESSAGES.MUNICIPALITY_NOT_FOUND,
      DELETE: MESSAGES.MUNICIPALITY_NOT_FOUND,
    },
    "with invalid string format": {
      GET: MESSAGES.MUNICIPALITY_NOT_FOUND,
      DELETE: MESSAGES.MUNICIPALITY_NOT_FOUND,
    },
  },
  DATA_SOURCES: {
    "with non-existent UUID": {
      GET: MESSAGES.DATA_SOURCE_NOT_FOUND,
      PUT: MESSAGES.DATA_SOURCE_NOT_FOUND,
      DELETE: MESSAGES.DATA_SOURCE_NOT_FOUND,
    },
    "with invalid UUID format": { GET: MESSAGES.DATA_SOURCE_ID_REQUIRED },
    "with invalid string format": { GET: MESSAGES.DATA_SOURCE_ID_REQUIRED },
  },
  DATALAYERS: {
    "with non-existent UUID": {
      POST: MESSAGES.DATA_LAYER_NOT_FOUND,
      GET: MESSAGES.DATA_LAYER_NOT_FOUND,
    },
    "with invalid UUID format": {
      POST: MESSAGES.DATA_LAYER_ID_REQUIRED,
      GET: MESSAGES.DATA_LAYER_ID_REQUIRED,
    },
    "with invalid string format": {
      POST: MESSAGES.DATA_LAYER_ID_REQUIRED,
      GET: MESSAGES.DATA_LAYER_ID_REQUIRED,
    },
  },
  MAPS: {
    "with non-existent UUID": {
      GET: MESSAGES.MAP_NOT_FOUND,
      PUT: MESSAGES.RESOURCE_NOT_FOUND,
      DELETE: MESSAGES.RESOURCE_NOT_FOUND,
    },
    "with invalid UUID format": ALL_UNDEFINED,
    "with invalid string format": ALL_UNDEFINED,
  },
  MAPS_REPORTS: {
    "with non-existent UUID": {
      GET: MESSAGES.MAP_NOT_FOUND,
      POST: undefined,
      PUT: undefined,
    },
    "with invalid UUID format": ALL_UNDEFINED,
    "with invalid string format": ALL_UNDEFINED,
  },
  INSTANCES: {
    "with non-existent UUID": { GET: "Instance not found" },
    "with invalid UUID format": { GET: undefined },
    "with invalid string format": { GET: undefined },
  },
  COOKIES_POLICY: {
    "with non-existent UUID": {
      GET: "Unauthorized access to user cookies policy",
    },
    "with invalid UUID format": { GET: "UserId is required" },
    "with invalid string format": { GET: "UserId is required" },
  },
  REPORTS: {
    ...ALL_UNDEFINED,
    "with non-existent UUID": {
      GET: MESSAGES.MAP_NOT_FOUND,
      PUT: undefined,
      DELETE: MESSAGES.MAP_NOT_FOUND,
    },
  },
  PLOTS : {
    "with non-existent UUID": {
      GET: MESSAGES.PLOT_OR_DATALAYER_NOT_FOUND,
      DELETE: MESSAGES.PLOT_OR_DATALAYER_NOT_FOUND,
      PUT: MESSAGES.PLOT_OR_DATALAYER_NOT_FOUND,
    },
    "with invalid UUID format": ALL_UNDEFINED,
    "with invalid string format": ALL_UNDEFINED,
  }
};

const unknownIdCases = [
  {
    name: "with non-existent UUID",
    id: TEST_UUID,
    expectedStatus: 400,
  },
  {
    name: "with invalid UUID format",
    id: "invalid-uuid-test-format-1234",
    expectedStatus: 400,
  },
  {
    name: "with invalid string format",
    id: "not-a-uuid",
    expectedStatus: 400,
  },
];

const endpoints = [
  {
    name: "Municipalities",
    path: "/municipalities/:municipalityId",
    methods: ["GET", "PUT", "DELETE"],
    data: {
      name: TEST_NAME,
      region: "Europe",
      geographicalBoundary: {
        minLatitude: 38.9,
        minLongitude: -0.13,
        maxLatitude: 38.92,
        maxLongitude: -0.09,
      },
    },
    expectedMessages: {
      ...ENDPOINT_MESSAGES.ALL_UNDEFINED,
      "with non-existent UUID": {
        GET: MESSAGES.MUNICIPALITY_NOT_FOUND,
        PUT: MESSAGES.MUNICIPALITY_NOT_FOUND,
        DELETE: MESSAGES.MUNICIPALITY_NOT_FOUND,
      },
    },
  },
  {
    name: "Data Sources",
    path: "/dataSources/:dataSourceId",
    methods: ["GET", "PUT", "DELETE"],
    data: {
      name: TEST_NAME,
      sourceConfiguration: {
        type: "EXTERNAL",
        url: "https://test.com",
        headers: [],
      },
      securityConfiguration: {
        type: "EU_LDT_IDENTITY_MANAGEMENT",
        headers: [],
      },
      attribution: "P&V",
    },
    expectedMessages: ENDPOINT_MESSAGES.DATA_SOURCES,
  },
  {
    name: "Data from a data layer",
    path: "/dataLayers/:dataLayerId/updateLayer?type=geo",
    methods: ["GET"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.DATALAYERS,
      "with invalid UUID format": { GET: undefined },
      "with invalid string format": { GET: undefined },
    },
  },
  {
    name: "Maps delete and get",
    path: "/maps/:mapId",
    methods: ["GET", "DELETE"],
    expectedMessages: ENDPOINT_MESSAGES.MAPS,
  },
  {
    name: "Map update with invalid data",
    path: "/maps/:mapId",
    methods: ["PUT"],
    data: {
      name: TEST_NAME,
      description: TEST_DESCRIPTION,
      scope: "PUBLIC",
      style_url: "non-existent-style",
      layers: ["non-existent-layer"],
      plots: ["non-existent-plot"],
      municipalities: ["non-existent-municipality"],
    },
    expectedMessages: ENDPOINT_MESSAGES.ALL_UNDEFINED,
  },
  {
    name: "Export map as a datafile",
    path: "/maps/:mapId/data",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: MESSAGES.RESOURCE_NOT_FOUND },
    },
  },
  {
    name: "Export map as a image",
    path: "/maps/:mapId/image?exportData=%7B%22format%22%3A%22png%22%2C%22width%22%3A1238%2C%22height%22%3A914%2C%22legend%22%3Atrue%2C%22layers%22%3A%5B%224f1bee9c-1dd2-40dc-a997-c3cb1e5df067%22%5D%7D",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: MESSAGES.RESOURCE_NOT_FOUND },
    },
  },
  {
    name: "Plots by id",
    path: "/dataLayers/:dataLayerId/plots/:plotId",
    methods: ["DELETE", "PUT", "GET"],
    data: {
      name: TEST_NAME,
      plotType: "BAR_DIAGRAM",
      configuration: {
        additionalProp1: {}
      }
    },
    expectedMessages: ENDPOINT_MESSAGES.PLOTS,
  },
  {
    name: "Plots",
    path: "/dataLayers/:dataLayerId/plots",
    methods: ["POST", "GET"],
    data: {
      name: TEST_NAME,
      plotType: "BAR_DIAGRAM",
      configuration: {
        additionalProp1: {}
      }
    },
    expectedMessages: {
      "with non-existent UUID": { POST: MESSAGES.DATA_LAYER_NOT_FOUND, GET: MESSAGES.DATA_LAYER_NOT_FOUND },
    },
  },
  {
    name: "Data Layers by id",
    path: "/dataLayers/:dataLayerId",
    methods: ["DELETE", "PUT", "GET"],
    data: {
      name: "string",
      dataSource: TEST_UUID,
      type: "BASE",
      configuration: {
        additionalProp1: "string",
        additionalProp2: "string",
        additionalProp3: "string"
      }
    },
    expectedMessages: {
      "with non-existent UUID": { DELETE: MESSAGES.RESOURCE_NOT_FOUND, PUT: MESSAGES.RESOURCE_NOT_FOUND, GET: MESSAGES.DATA_LAYER_NOT_FOUND },
    },
  },
  {
    name: "Create Data Layer",
    path: "/dataLayers",
    methods: ["POST"],
    data: {
      name: "string",
      dataSource: TEST_UUID,
      type: "BASE",
      configuration: {
        additionalProp1: "string",
        additionalProp2: "string",
        additionalProp3: "string"
      }
    },
    expectedMessages: {
      "with non-existent UUID": { POST: MESSAGES.RESOURCE_NOT_FOUND },
      "with invalid UUID format": { POST: MESSAGES.RESOURCE_NOT_FOUND },
      "with invalid string format": { POST: MESSAGES.RESOURCE_NOT_FOUND },
    },
  },
  {
    name: "Export plot as a image",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export/image?format=jpeg&width=100&height=200",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: MESSAGES.DATA_LAYER_NOT_FOUND },
    },
  },
  {
    name: "Export plot as a image with invalid format",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export/image?format=invalid&width=100&height=200",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: undefined },
    },
  },
  {
    name: "Export plot as a image with invalid dimensions",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export/image?format=jpeg&width=a&height=b",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: undefined },
    },
  },
  {
    name: "Export plot as a image with out of range dimensions",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export/image?format=jpeg&width=10000&height=20000",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: undefined },
    },
  },
  {
    name: "Export plot as a image without format",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export/image",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: undefined },
    },
  },
  {
    name: "Export plot data",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export?format=json",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: MESSAGES.PLOT_OR_DATALAYER_NOT_FOUND },
    },
  },
  {
    name: "Export plot data with invalid format",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export?format=invalid",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: undefined },
    },
  },
  {
    name: "Data Sources check dependencies",
    path: "/dataSources/:dataSourceId/check-dependencies",
    methods: ["GET"],
    expectedMessages: ENDPOINT_MESSAGES.DATA_SOURCES,
  },
  {
    name: "Map check dependencies",
    path: "/maps/:mapId/check-dependencies",
    methods: ["GET"],
    expectedMessages: ENDPOINT_MESSAGES.MAPS_REPORTS,
  },
  {
    name: "Data layer check dependencies",
    path: "/dataLayers/:dataLayerId/check-dependencies",
    methods: ["GET"],
    expectedMessages: ENDPOINT_MESSAGES.DATALAYERS,
  },
  {
    name: "Municipalities check dependencies",
    path: "/municipalities/:municipalityId/check-dependencies",
    methods: ["GET"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.ALL_UNDEFINED,
      "with non-existent UUID": { GET: MESSAGES.MUNICIPALITY_NOT_FOUND },
    },
  },
  {
    name: "Map Plots check dependencies",
    path: "/maps/:mapId/check-plot-dependencies/:plotId",
    methods: ["GET"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.ALL_UNDEFINED,
      "with non-existent UUID": { GET: MESSAGES.MAP_NOT_FOUND },
    },
  },
  {
    name: "Data layer Plots check dependencies",
    path: "/dataLayers/:dataLayerId/plots/:plotId/check-dependencies",
    methods: ["GET"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.ALL_UNDEFINED,
      "with non-existent UUID": { GET: "Plot or DataLayer not found" },
    },
  },
  {
    name: "Map Plots check dependencies plotId",
    path: `/maps/${TEST_UUID}/check-plot-dependencies/:plotId`,
    methods: ["GET"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.ALL_UNDEFINED,
      "with non-existent UUID": { GET: MESSAGES.MAP_NOT_FOUND },
    },
  },
  {
    name: "Map Layers check dependencies",
    path: "/maps/:mapId/check-layer-dependencies/:layerKey",
    methods: ["GET"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.ALL_UNDEFINED,
      "with non-existent UUID": { GET: MESSAGES.MAP_NOT_FOUND },
    },
  },
  {
    name: "Plots by name",
    path: "/dataLayers/:dataLayerId/plots/name/:plotNameId",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: MESSAGES.DATA_LAYER_NOT_FOUND },
    },
  },
  {
    name: "Plots by name without name",
    path: "/dataLayers/:dataLayerId/plots/name",
    methods: ["GET"],
    expectedMessages: {
      "with non-existent UUID": { GET: undefined },
    },
  },
  {
    name: "Notifications",
    path: "/notifications/:notificationId/FAKE_API_KEY",
    methods: ["POST"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.DATALAYERS,
      "with non-existent UUID": {
        POST: "Data layer not found for the provided dataLayerId and API key",
      },
    },
  },
  {
    name: "Report instance file",
    path: "/maps/:mapId/reports/:reportId/instances/:instanceId/file",
    methods: ["GET"],
    expectedMessages: ENDPOINT_MESSAGES.INSTANCES,
  },
  {
    name: "Generate and retrieve a Report instance file",
    path: "/maps/:mapId}/reports/:reportId/file",
    methods: ["GET"],
    expectedMessages: {
      ...ALL_UNDEFINED,
      "with non-existent UUID": { GET: "Report or map not found" },
    },
  },
  {
    name: "Reports for a map",
    path: "/maps/:mapId/reports",
    methods: ["GET", "POST"],
    data: {
      name: TEST_NAME,
      description: TEST_DESCRIPTION,
      scope: "PRIVATE",
      layers: [TEST_UUID],
      plots: [TEST_UUID],
      frecuency: "DTSTART:20260312T140000Z\nRRULE:FREQ=DAILY;COUNT=1",
      map_id: TEST_UUID,
    },
    expectedMessages: ENDPOINT_MESSAGES.MAPS_REPORTS,
  },
  {
    name: "Reports by Id",
    path: "/maps/:mapId/reports/:reportId",
    methods: ["GET", "PUT", "DELETE"],
    data: {
      name: TEST_NAME,
      description: TEST_DESCRIPTION,
      scope: "PRIVATE",
      layers: ["non-uuid"],
      plots: ["non-uuid"],
      frecuency: "DTSTART:20260312T140000Z\nRRULE:FREQ=DAILY;COUNT=1",
    },
    expectedMessages: ENDPOINT_MESSAGES.REPORTS,
  },
  {
    name: "Create a report for a map with invalid data",
    path: "/maps/:mapId/reports",
    methods: ["POST"],
    data: {
      name: TEST_NAME,
      description: TEST_DESCRIPTION,
      scope: "PRIVATE",
      layers: ["non-existent-layer-id"],
      plots: [],
      frecuency: "DTSTART:20260312T140000Z\nRRULE:FREQ=DAILY;COUNT=1",
      map_id: "non-id",
    },
    expectedMessages: ENDPOINT_MESSAGES.MAPS_REPORTS,
  },
  {
    name: "Updates an existing report for a specific map",
    path: "/maps/:mapId/reports/:reportId",
    methods: ["PUT"],
    data: {
      name: TEST_NAME,
      description: TEST_DESCRIPTION,
      scope: "PRIVATE",
      layers: [TEST_UUID],
      plots: [TEST_UUID],
      frecuency: "DTSTART:20260312T140000Z\nRRULE:FREQ=DAILY;COUNT=1",
      map_id: TEST_UUID,
    },
    expectedMessages: ENDPOINT_MESSAGES.MAPS_REPORTS,
  },
  {
    name: "Exports the data of a specific plot",
    path: "/dataLayers/:dataLayerId/plots/:plotId/export?format=csv",
    methods: ["GET"],
    expectedMessages: {
      ...ENDPOINT_MESSAGES.ALL_UNDEFINED,
      "with non-existent UUID": { GET: MESSAGES.PLOT_OR_DATALAYER_NOT_FOUND },
    },
  },
  {
    name: "cookie policy accepted by a specific user",
    path: "/cookies/cookiePolicy/:userId",
    methods: ["GET"],
    expectedMessages: ENDPOINT_MESSAGES.COOKIES_POLICY,
  },
];

async function getById(endpoint: string, id: string) {
  const api = await newApiContext();
  const finalPath = endpoint.replace(/:[^/]+/g, id);
  return api.get(`${baseURL}${finalPath}`);
}

async function updateById(endpoint: string, id: string, data: any) {
  const api = await newApiContext();
  const finalPath = endpoint.replace(/:[^/]+/g, id);
  return api.put(`${baseURL}${finalPath}`, { data });
}

async function createWithId(endpoint: string, id: string, data: any) {
  const api = await newApiContext();
  const finalPath = endpoint.replace(/:[^/]+/g, id);
  return api.post(`${baseURL}${finalPath}`, { data });
}

async function deleteById(endpoint: string, id: string) {
  const api = await newApiContext();
  const finalPath = endpoint.replace(/:[^/]+/g, id);
  return api.delete(`${baseURL}${finalPath}`);
}

async function getPath(endpoint: any) {
  return typeof endpoint.path === "function"
    ? await endpoint.path()
    : endpoint.path;
}

// filter((endpoint) => endpoint.name.includes("Maps")).
endpoints.forEach((endpoint) => {
  test.describe(endpoint.name, () => {
    unknownIdCases.forEach((testCase) => {
      if (endpoint.methods.includes("GET")) {
        test(`GET ${testCase.name} should return ${testCase.expectedStatus}`, async () => {
          const path = await getPath(endpoint);
          const response = await getById(path, testCase.id);
          expect(response.status()).toBe(testCase.expectedStatus);
          const body = await response.json();
          const expectedMessage = (endpoint.expectedMessages as any)?.[
            testCase.name
          ]?.GET;
          expect(body.details).toBe(expectedMessage);
        });
      }

      if (endpoint.methods.includes("POST")) {
        test(`POST ${testCase.name} should return ${testCase.expectedStatus}`, async () => {
          const path = await getPath(endpoint);
          const response = await createWithId(path, testCase.id, endpoint.data);
          expect(response.status()).toBe(testCase.expectedStatus);
          const body = await response.json();
          const expectedMessage = (endpoint.expectedMessages as any)?.[
            testCase.name
          ]?.POST;
          expect(body.details).toBe(expectedMessage);
        });
      }

      if (endpoint.methods.includes("PUT")) {
        test(`PUT ${testCase.name} should return ${testCase.expectedStatus}`, async () => {
          const path = await getPath(endpoint);
          const response = await updateById(path, testCase.id, endpoint.data);
          expect(response.status()).toBe(testCase.expectedStatus);
          const body = await response.json();
          const expectedMessage = (endpoint.expectedMessages as any)?.[
            testCase.name
          ]?.PUT;
          expect(body.details).toBe(expectedMessage);
        });
      }

      if (endpoint.methods.includes("DELETE")) {
        test(`DELETE ${testCase.name} should return ${testCase.expectedStatus}`, async () => {
          const path = await getPath(endpoint);
          const response = await deleteById(path, testCase.id);
          expect(response.status()).toBe(testCase.expectedStatus);
          const body = await response.json();
          const expectedMessage = (endpoint.expectedMessages as any)?.[
            testCase.name
          ]?.DELETE;
          expect(body.details).toBe(expectedMessage);
        });
      }
    });
  });
});

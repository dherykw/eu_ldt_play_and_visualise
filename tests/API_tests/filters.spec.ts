// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { test, expect } from "@playwright/test";
import { newApiContext, baseURL } from "./utils/apiClient";

const STATUS_OK = 200;
const STATUS_BAD_REQUEST = 400;
const INVALID_FILTERS_MSG = "Invalid filters format";

const invalidFiltersCases = [
  {
    name: "with unknown filter operator",
    filters: [{ field: "name", op: "unk", value: "val" }],
  },
  {
    name: "with unknown filter field",
    filters: [{ field: "unknown_field", op: "eq", value: "val" }],
  },  
  {
    name: "with invalid data type",
    filters: [{ field: "id", op: "lk", value: "val" }],
  },
  {
    name: "without filters array",
    filters: { field: "unknown_field", op: "lk", value: "val" },
  },
  {
    name: "with invalid filter format",
    filters: { test: "unknown_field", value: "val" },
  },
  {
    name: "with invalid json filter",
    filters: '"name","op":"lk","value":"val"}]',
  },
];

const endpoints = [
  {
    name: "Instances",
    path: "/instances",
    validFilters: [
      {
        field: "report_id",
        op: "eq",
        value: "96708be9-a7a5-4b5b-b4f7-0844ec6b98cb",
      },
      { field: "created_at", op: "gte", value: "2026-02-28T23:00:00.000Z" },
      { field: "created_at", op: "lte", value: "2026-03-11T22:59:59.999Z" },
    ],
  },
  {
    name: "Municipalities",
    path: "/municipalities",
    validFilters: [
      { field: "name", op: "lk", value: "test" },
      { field: "region", op: "lk", value: "europe" },
    ],
  },
  {
    name: "Reports",
    path: "/reports",
    validFilters: [
      { field: "name", op: "lk", value: "test" },
      {
        field: "map_id",
        op: "eq",
        value: "c3395813-6a40-4b0f-96c6-dd48d3f1be52",
      },
      { field: "scope", op: "eq", value: "PRIVATE" },
      { field: "frecuency", op: "lk", value: "COUNT=1" },
    ],
  },
  {
    name: "Maps",
    path: "/maps",
    validFilters: [
      { field: "name", op: "lk", value: "test" },
      { field: "scope_type", op: "eq", value: "PRIVATE" },
      {
        field: "style_url",
        op: "eq",
        value: "b1319530-1775-4a7b-a752-b78ee33b3977",
      },
    ],
  },
  {
    name: "Data Sources",
    path: "/dataSources",
    validFilters: [
      { field: "name", op: "lk", value: "test" },
      {
        field: "sourceConfiguration.source_type_id",
        op: "eq",
        value: "EU_LDT_DATA_PLATFORM",
      },
      {
        field: "securityConfiguration.security_type_id",
        op: "eq",
        value: "EU_LDT_IDENTITY_MANAGEMENT",
      },
    ],
  },
  {
    name: "Data Layers",
    path: "/dataLayers",
    validFilters: [
      { field: "name", op: "lk", value: "test" },
      { field: "type", op: "eq", value: "STATIC" },
      {
        field: "datasource_id",
        op: "eq",
        value: "8c4275d9-3af5-4ebc-b3c0-98153df17b4c",
      },
    ],
  },
  {
    name: "Assets",
    path: "/assets",
    validFilters: [{ field: "type", op: "eq", value: "Map" }],
  },
  {
    name: "Plots",
    path: getPlotsPath,
    validFilters: [
      { field: "name", op: "lk", value: "test" },
      { field: "plot_type", op: "eq", value: "HISTOGRAM" },
    ],
  },
];

async function getWithFilters(endpoint: string, filters?: any[] | any) {
  const api = await newApiContext();
  const params = filters
    ? { params: { filters: JSON.stringify(filters) } }
    : undefined;
  return api.get(baseURL + endpoint, params);
}

async function getPlotsPath() {
  const api = await newApiContext();
  const response = await api.get(
    baseURL + "/dataLayers?select=true&page=1&pageSize=1",
  );
  const data = await response.json();
  const dataLayers = data.data || data.dataLayers || data;
  return `/dataLayers/${dataLayers[0].id}/plots`;
}

async function getPath(endpoint: any) {
  return typeof endpoint.path === "function"
    ? await endpoint.path()
    : endpoint.path;
}

endpoints.forEach((endpoint) => {
  test.describe(endpoint.name, () => {
    test(`GET ${endpoint.name} without filters should return 200`, async () => {
      const path = await getPath(endpoint);
      const response = await getWithFilters(path);
      expect(response.status()).toBe(STATUS_OK);
    });

    test(`GET ${endpoint.name} with valid filters should return 200`, async () => {
      const path = await getPath(endpoint);
      const response = await getWithFilters(path, endpoint.validFilters);
      expect(response.status()).toBe(STATUS_OK);
    });

    invalidFiltersCases.forEach((testCase) => {
      test(`GET ${endpoint.name} ${testCase.name} should return 400`, async () => {
        const path = await getPath(endpoint);
        const response = await getWithFilters(path, testCase.filters);
        expect(response.status()).toBe(STATUS_BAD_REQUEST);
        const body = await response.json();
        expect(body.details).toBe(INVALID_FILTERS_MSG);
      });
    });
  });
});

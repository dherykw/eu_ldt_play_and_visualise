// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import { test, expect, request, APIRequestContext } from '@playwright/test';
import { __dirname, baseURL, newApiContext } from './utils/apiClient';
import { getAssetData } from './utils/checkAssets';
import * as fs from 'fs';
import { ApiUser } from '../acceptance_setup/getToken';

const DEFAULT_MAP_FIELDS = {
  scope: 'PUBLIC',
  description: 'string',
  layers: [],
  plots: [],
  municipalities: [],
  restricted_read: ['test_restricted_read', 'other.users'],
  restricted_write: ['test_restricted_write'],
};

const DEFAULT_IMAGE_EXPORT_PAYLOAD = { format: 'png', width: 800, height: 600, legend: false, layers: [] };

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

function getLayerPayload() {
  const layer = JSON.parse(
    fs.readFileSync(__dirname + '/../../acceptance_setup/temp/dataLayers/AT_Test_tim.json', 'utf8')
  );
  return {
    id: layer.id,
    configuration: {
      key: `${layer.id}-circle`,
      name: 'Rivers',
      type: 'circle',
      color: '{"type":"FIX","default":"#FF0000"}',
      opacity: 100,
      visibility: true,
      interactive: 'true',
      beforeKey: null,
      height: 0,
      unit: 'M',
    },
  };
}

function getPlotPayload(dataLayerId: string) {
  const plot = JSON.parse(fs.readFileSync(__dirname + '/../../acceptance_setup/temp/plots/Map_test_tim.json', 'utf8'));

  return {
    id: plot.id,
    configuration: {
      key: `plot-${plot.id}`,
      name: 'Map_test_tim',
      visibility: true,
      dataLayerId,
    },
  };
}

function verifyField(
  testCase: string,
  actualData: any,
  expectedData: any,
  field: string,
  matcher: 'strict' | 'loose' = 'loose'
) {
  const expectMethod = matcher === 'strict' ? 'toStrictEqual' : 'toEqual';
  
  if (field in expectedData) {
    const expectedValue = expectedData[field];
    if (expectedValue !== undefined) {
      expect(actualData[field], `${testCase}: Field '${field}' should match expected value`)[expectMethod](expectedValue);
    } else {
      expect(actualData[field], `${testCase}: Field '${field}' should be undefined`).toBeUndefined();
    }
  } else {
    expect(actualData[field], `${testCase}: Field '${field}' should be undefined`).toBeUndefined();
  }
}

async function verifyMapAccess(
  id: string,
  name: string,
  apiContext: APIRequestContext,
  testCase: string,
  expectedResult: {
    status: number;
    shouldBeInList: boolean;
    actions?: { readOnly: boolean; reports: boolean };
    restricted_read?: string[];
    restricted_write?: string[];
  }
) {

  const filters = JSON.stringify([{ field: 'name', op: 'lk', value: name }]);
  const listRes = await apiContext.get(baseURL + `/maps?filters=${encodeURIComponent(filters)}`);
  expect(listRes.status()).toBe(200);
  
  const listData = await listRes.json();
  const foundInList = listData.find((m: any) => m.id === id);
  
  if (expectedResult.shouldBeInList) {
    expect(foundInList, `${testCase}:  Map should be visible in the list`).toBeDefined();
  } else {
    expect(foundInList, `${testCase}:  Map should not be visible in the list`).toBeUndefined();
  }
  
  const getRes = await apiContext.get(baseURL + `/maps/${id}`);
  const actualStatus = getRes.status();
  expect(actualStatus, `${testCase}:  Expected status ${expectedResult.status}`).toBe(expectedResult.status);

  if (actualStatus === 200) {
    const getResData = await getRes.json();
    
    verifyField(testCase, getResData, expectedResult, 'actions', 'strict');
    verifyField(testCase, getResData, expectedResult, 'restricted_read');
    verifyField(testCase, getResData, expectedResult, 'restricted_write');
  }
}

test.describe('Maps', () => {
  const mapBase = JSON.parse(
    fs.readFileSync(__dirname + '/../../acceptance_setup/temp/dataLayers/Liberty_layer.json', 'utf8')
  );
  const municipality = JSON.parse(
    fs.readFileSync(__dirname + '/../../acceptance_setup/temp/municipalities/Valencia.json', 'utf8')
  );
  const mapLayer = getLayerPayload();
  const mapPlot = getPlotPayload(mapLayer.id);

  test('POST -> PUT -> DELETE', async () => {
    const api = await newApiContext();
    const anonApi = await request.newContext();
    const name = `test-map-${randSuffix()}`;

    const createPayload: any = {
      ...DEFAULT_MAP_FIELDS,
      name,
      style_url: mapBase.id,
      municipalities: [municipality.id],
      layers: [mapLayer],
      plots: [mapPlot],
    };
    const createRes = await api.post(baseURL + '/maps', { data: createPayload });
    expect(createRes.status()).toBe(201);

    const created = await createRes.json();
    const id = created?.id;
    expect(id, 'Map ID should be returned').toBeDefined();

    const createAssetData = await getAssetData(api, baseURL, id);
    expect(createAssetData).toStrictEqual({
      name,
      type: 'Map',
      deleted: false,
      lineage: [
        { asset_id: mapBase.id, relation: 'USES' },
        { asset_id: municipality.id, relation: 'USES' },
        { asset_id: mapLayer.id, relation: 'USES' },
        { asset_id: mapPlot.id, relation: 'USES' },
      ],
      changes: ['CREATE'],
    });

    const getResUser = await api.get(baseURL + `/maps/${id}`);
    expect(getResUser.status()).toBe(200);
    const getResDataUser = await getResUser.json();
    expect(getResDataUser.actions).toStrictEqual({ readOnly: false, reports: true });
    expect(getResDataUser.restricted_read).toBeUndefined();
    expect(getResDataUser.restricted_write).toBeUndefined();

    const exportImageResUser = await api.get(
      baseURL + `/maps/${id}/image?exportData=${encodeURIComponent(JSON.stringify(DEFAULT_IMAGE_EXPORT_PAYLOAD))}`
    );
    expect(exportImageResUser.status(), `Map should be exportable for users`).toBe(200);

    const exportDataResUser = await api.get(
      baseURL + `/maps/${id}/data?layers=${encodeURIComponent(JSON.stringify([mapLayer.id]))}`
    );
    expect(exportDataResUser.status(), `Map data should be exportable for users`).toBe(200);

    const getPlotResUser = await api.get(baseURL + `/dataLayers/${mapLayer.id}/plots/${mapPlot.id}`);
    expect(getPlotResUser.status()).toBe(200);

    const getResAnon = await anonApi.get(baseURL + `/maps/${id}`);
    expect(getResAnon.status()).toBe(200);
    const getResDataAnon = await getResAnon.json();
    expect(getResDataAnon.actions, 'Anonymous user actions should be readOnly and no reports').toStrictEqual({
      readOnly: true,
      reports: false,
    });

    const exportImageResAnon = await anonApi.get(
      baseURL + `/maps/${id}/image?exportData=${encodeURIComponent(JSON.stringify(DEFAULT_IMAGE_EXPORT_PAYLOAD))}`
    );
    expect(exportImageResAnon.status(), `Map should be exportable for anonymous users`).toBe(200);

    const exportDataResAnon = await anonApi.get(
      baseURL + `/maps/${id}/data?layers=${encodeURIComponent(JSON.stringify([mapLayer.id]))}`
    );
    expect(exportDataResAnon.status(), `Map data should be exportable for anonymous users`).toBe(200);

    const getPlotResAnon = await anonApi.get(baseURL + `/dataLayers/${mapLayer.id}/plots/${mapPlot.id}`);
    expect(getPlotResAnon.status(), 'Anonymous user should have access to the plot').toBe(200);

    const exportPlotImageResAnon = await anonApi.get(
      baseURL + `/dataLayers/${mapLayer.id}/plots/${mapPlot.id}/export/image?format=png&width=800&height=600`
    );
    expect(exportPlotImageResAnon.status(), 'Anonymous user should have access to export plot as image').toBe(200);

    const exportDataPlotResAnon = await anonApi.get(
      baseURL + `/dataLayers/${mapLayer.id}/plots/${mapPlot.id}/export?format=json`
    );
    expect(exportDataPlotResAnon.status(), 'Anonymous user should have access to export plot data').toBe(200);

    const duplicateRes = await api.post(baseURL + '/maps', { data: createPayload });

    const newName = `updated-${name}`;
    const updateRes = await api.put(baseURL + `/maps/${id}`, {
      data: {
        ...createPayload,
        name: newName,
        description: 'Updated map description',
        municipalities: [],
        layers: [],
        plots: [],
      },
    });
    expect(updateRes.status()).toBe(200);

    const updateAssetData = await getAssetData(api, baseURL, id);
    expect(updateAssetData).toStrictEqual({
      name: newName,
      type: 'Map',
      deleted: false,
      lineage: [{ asset_id: mapBase.id, relation: 'USES' }],
      changes: ['CREATE', 'UPDATE'],
    });

    const deleteRes = await api.delete(baseURL + `/maps/${id}`);
    expect(deleteRes.status()).toBe(204);

    const deleteAssetData = await getAssetData(api, baseURL, id);
    expect(deleteAssetData).toStrictEqual({
      name: newName,
      type: 'Map',
      deleted: true,
      lineage: [],
      changes: ['CREATE', 'UPDATE', 'DELETE'],
    });

    expect(duplicateRes.status(), 'Resource with same name should not be created.').toBe(409);
  });

  test('PUT should return 409 when updating with an existing name', async () => {
    const api = await newApiContext();

    const getMaps = await api.get(baseURL + '/maps?page=1&pageSize=2');
    expect(getMaps.status()).toBe(200);
    const mapsData = await getMaps.json();
    const maps = mapsData?.data || mapsData;

    expect(maps.length).toBe(2);

    const map1 = maps[0];
    const map2 = maps[1];

    const updateRes = await api.put(baseURL + `/maps/${map1.id}`, {
      data: {
        name: map2.name,
        style_url: map1.style_url,
        ...DEFAULT_MAP_FIELDS,
      },
    });

    expect(updateRes.status(), 'Resource with same name should not be updated.').toBe(409);
  });

  ['PUBLIC', 'PRIVATE'].forEach((targetScope) => {
    test(`PUT should clear restricted fields when changing from RESTRICTED to ${targetScope}`, async () => {
      const api = await newApiContext();
      const name = `test-map-restricted-${randSuffix()}`;

      const createPayload: any = {
        ...DEFAULT_MAP_FIELDS,
        name,
        scope: 'RESTRICTED',
        style_url: mapBase.id,
        municipalities: [],
        layers: [mapLayer],
        plots: [mapPlot],
      };

      const createRes = await api.post(baseURL + '/maps', { data: createPayload });
      expect(createRes.status()).toBe(201);

      const created = await createRes.json();
      const id = created?.id;
      expect(id, 'Map ID should be returned').toBeDefined();

      const getCreatedRes = await api.get(baseURL + `/maps/${id}`);
      expect(getCreatedRes.status()).toBe(200);
      const createdData = await getCreatedRes.json();
      expect(createdData.scope).toBe('RESTRICTED');
      expect(createdData.restricted_read).toEqual(DEFAULT_MAP_FIELDS.restricted_read);
      expect(createdData.restricted_write).toEqual(DEFAULT_MAP_FIELDS.restricted_write);

      const updateRes = await api.put(baseURL + `/maps/${id}`, {
        data: {
          ...createPayload,
          scope: targetScope,
        },
      });
      expect(updateRes.status()).toBe(200);

      const getUpdatedRes = await api.get(baseURL + `/maps/${id}`);
      expect(getUpdatedRes.status()).toBe(200);
      const updatedData = await getUpdatedRes.json();
      expect(updatedData.scope).toBe(targetScope);
      expect(
        updatedData.restricted_read,
        `restricted_read should be undefined when scope is ${targetScope}`
      ).toBeUndefined();
      expect(
        updatedData.restricted_write,
        `restricted_write should be undefined when scope is ${targetScope}`
      ).toBeUndefined();

      await api.delete(baseURL + `/maps/${id}`);
    });
  });

  ['PRIVATE', 'RESTRICTED'].forEach((scope) => {
    test(`Anonymous user - ${scope} Maps`, async () => {
      const api = await newApiContext();
      const name = `test-map-${randSuffix()}`;

      const createPayload: any = {
        ...DEFAULT_MAP_FIELDS,
        name,
        scope,
        style_url: mapBase.id,
        municipalities: [],
        layers: [mapLayer],
        plots: [mapPlot],
      };
      const createRes = await api.post(baseURL + '/maps', { data: createPayload });
      expect(createRes.status()).toBe(201);

      const created = await createRes.json();
      const id = created?.id;
      expect(id, 'Map ID should be returned').toBeDefined();

      const exportMapDataResUser = await api.get(
        baseURL + `/maps/${id}/image?exportData=${encodeURIComponent(JSON.stringify(DEFAULT_IMAGE_EXPORT_PAYLOAD))}`
      );
      expect(exportMapDataResUser.status(), `${scope} map should be exportable`).toBe(200);

      const listResUser = await api.get(baseURL + '/maps');
      expect(listResUser.status()).toBe(200);
      const listDataUser = await listResUser.json();
      const found = listDataUser.find((m: any) => m.id === id);
      expect(found, 'Created map should be visible in the list').toBeDefined();

      const getByIdResUser = await api.get(baseURL + `/maps/${id}`);
      expect(getByIdResUser.status(), 'Created map should be retrievable by ID').toBe(200);

      const getResDataUser = await getByIdResUser.json();
      expect(getResDataUser.actions).toStrictEqual({ readOnly: false, reports: true });

      if (scope === 'RESTRICTED') {
        expect(getResDataUser.restricted_read).toEqual(DEFAULT_MAP_FIELDS.restricted_read);
        expect(getResDataUser.restricted_write).toEqual(DEFAULT_MAP_FIELDS.restricted_write);
      } else {
        expect(getResDataUser.restricted_read).toBeUndefined();
        expect(getResDataUser.restricted_write).toBeUndefined();
      }

      const getPlotResUser = await api.get(baseURL + `/dataLayers/${mapLayer.id}/plots/${mapPlot.id}`);
      expect(getPlotResUser.status()).toBe(200);

      const exportPlotImageResUser = await api.get(
        baseURL + `/dataLayers/${mapLayer.id}/plots/${mapPlot.id}/export/image?format=png&width=800&height=600`
      );
      expect(exportPlotImageResUser.status(), 'Anonymous user should have access to export plot as image').toBe(200);

      const exportDataPlotResUser = await api.get(
        baseURL + `/dataLayers/${mapLayer.id}/plots/${mapPlot.id}/export?format=json`
      );
      expect(exportDataPlotResUser.status(), 'Anonymous user should have access to export plot data').toBe(200);

      const anonApi = await request.newContext({ baseURL });
      const listResAnon = await anonApi.get(baseURL + '/maps');
      expect(listResAnon.status()).toBe(200);

      const listDataAnon = await listResAnon.json();
      const allPublic = listDataAnon.every((m: any) => m.scope === 'PUBLIC' && m.actions.readOnly === true);
      expect(allPublic, 'All maps visible to anonymous users should be PUBLIC and readOnly').toBe(true);

      const foundAnon = listDataAnon.find((m: any) => m.id === id);
      expect(foundAnon, `${scope} map should not be visible to anonymous users`).toBeUndefined();

      const getByIdResAnon = await anonApi.get(baseURL + `/maps/${id}`);
      expect(getByIdResAnon.status(), `${scope} map should return 403 for anonymous users`).toBe(403);

      const exportImageResAnon = await anonApi.get(
        baseURL + `/maps/${id}/image?exportData=${encodeURIComponent(JSON.stringify(DEFAULT_IMAGE_EXPORT_PAYLOAD))}`
      );
      expect(exportImageResAnon.status(), `${scope} map should not be exportable for anonymous users`).toBe(403);

      const exportDataResAnon = await anonApi.get(
        baseURL + `/maps/${id}/data?layers=${encodeURIComponent(JSON.stringify([mapLayer.id]))}`
      );
      expect(exportDataResAnon.status(), `Map data should not be exportable for anonymous users`).toBe(403);

      const deleteRes = await api.delete(baseURL + `/maps/${id}`);
      expect(deleteRes.status()).toBe(204);
    });
  });

  test.only('RESTRICTED should works as expected', async () => {
    const adminApi = await newApiContext(ApiUser.TOOL1_ADMIN);
    const technicianApi = await newApiContext(ApiUser.TOOL1_TECHNICIAN);
    const userApi = await newApiContext(ApiUser.TOOL1_USER);

    const name = `test-map-restricted-${randSuffix()}`;

    const createPayload: any = {
      ...DEFAULT_MAP_FIELDS,
      name,
      scope: 'RESTRICTED',
      restricted_read: ['test_restricted_read'],
      restricted_write: ['test_restricted_write'],
      style_url: mapBase.id,
      municipalities: [],
      layers: [mapLayer],
      plots: [mapPlot],
    };

    const createRes = await adminApi.post(baseURL + '/maps', { data: createPayload });
    expect(createRes.status()).toBe(201);

    const created = await createRes.json();
    const id = created?.id;
    expect(id, 'Map ID should be returned').toBeDefined();

    // Map only ADMIN
    await verifyMapAccess(id, name, adminApi, 'ADMIN', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false, reports: true },
      restricted_read: createPayload.restricted_read,
      restricted_write: createPayload.restricted_write,
    });

    await verifyMapAccess(id, name, technicianApi, 'TECHNICIAN without access', {
      status: 403,
      shouldBeInList: false,
    });

    await verifyMapAccess(id, name, userApi, 'USER without access', {
      status: 403,
      shouldBeInList: false,
    });

    // Read access for all users
    const newRestrictedRead = [...createPayload.restricted_read, 'scope.openid'];
    const updateResReadAccess = await adminApi.put(baseURL + `/maps/${id}`, {
      data: {
        ...createPayload,
        restricted_read: newRestrictedRead,
      },
    });
    expect(updateResReadAccess.status()).toBe(200);

    await verifyMapAccess(id, name, adminApi, 'ADMIN', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false, reports: true },
      restricted_read: newRestrictedRead,
      restricted_write: createPayload.restricted_write,
    });

    await verifyMapAccess(id, name, technicianApi, 'TECHNICIAN with read access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: true, reports: true },
      restricted_read: newRestrictedRead,
      restricted_write: createPayload.restricted_write,
    });

    await verifyMapAccess(id, name, userApi, 'USER with read access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: true, reports: false },
      restricted_read: newRestrictedRead,
      restricted_write: createPayload.restricted_write,
    });

    // Full access for all logged users
    const newRestrictedWrite = [...createPayload.restricted_write, 'scope.openid'];
    const updateResWriteAccess = await adminApi.put(baseURL + `/maps/${id}`, {
      data: {
        ...createPayload,
        restricted_write: newRestrictedWrite,
      },
    });
    expect(updateResWriteAccess.status()).toBe(200);

    await verifyMapAccess(id, name, adminApi, 'ADMIN', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false, reports: true },
      restricted_read: createPayload.restricted_read,
      restricted_write: newRestrictedWrite,
    });

    await verifyMapAccess(id, name, technicianApi, 'TECHNICIAN with write access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false, reports: true },
      restricted_read: createPayload.restricted_read,
      restricted_write: newRestrictedWrite,
    });

    await verifyMapAccess(id, name, userApi, 'USER with write access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false, reports: false },
      restricted_read: createPayload.restricted_read,
      restricted_write: newRestrictedWrite,
    });

    const deleteRes = await technicianApi.delete(baseURL + `/maps/${id}`);
    expect(deleteRes.status()).toBe(204);
  });
});

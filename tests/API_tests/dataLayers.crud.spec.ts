// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import { test, expect } from '@playwright/test';
import { __dirname, baseURL, newApiContext } from './utils/apiClient';
import { getAssetData } from './utils/checkAssets';
import * as fs from 'fs';

const DEFAULT_DATA_LAYER_FIELDS = {
  type: 'BASE',
  configuration: {},
};

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

test.describe('DataLayers CRUD', () => {
  const dataSource = JSON.parse(
    fs.readFileSync(__dirname + '/../../acceptance_setup/temp/dataSources/AT_Airports.json', 'utf8')
  );
  test('POST -> PUT -> DELETE', async () => {
    const api = await newApiContext();
    const name = `test-dl-${randSuffix()}`;
    const createPayload: any = {
      name,
      dataSource: dataSource.id,
      ...DEFAULT_DATA_LAYER_FIELDS,
    };

    const createRes = await api.post(baseURL + '/dataLayers', { data: createPayload });
    expect(createRes.status()).toBe(201);

    const created = await createRes.json();
    const id = created?.data?.id || created?.id || created?.dataLayerId || created?.dataLayer?.id;
    if (!id) return;

    const createAssetData = await getAssetData(api, baseURL, id);
    expect(createAssetData).toStrictEqual({
      name,
      type: 'DataLayer',
      deleted: false,
      lineage: [{ asset_id: dataSource.id, relation: 'USES' }],
      changes: ['CREATE'],
    });

    const duplicateRes = await api.post(baseURL + '/dataLayers', { data: createPayload });

    const newName = `updated-${name}`;
    const updateRes = await api.put(baseURL + `/dataLayers/${id}`, {
      data: {
        ...createPayload,
        name: newName,
      },
    });
    expect(updateRes.status()).toBe(200);

    const updateAssetData = await getAssetData(api, baseURL, id);
    expect(updateAssetData).toStrictEqual({
      name: newName,
      type: 'DataLayer',
      deleted: false,
      lineage: [{ asset_id: dataSource.id, relation: 'USES' }],
      changes: ['CREATE', 'UPDATE'],
    });

    const deleteRes = await api.delete(baseURL + `/dataLayers/${id}`);
    expect(deleteRes.status()).toBe(204);

    const deleteAssetData = await getAssetData(api, baseURL, id);
    expect(deleteAssetData).toStrictEqual({
      name: newName,
      type: 'DataLayer',
      deleted: true,
      lineage: [{ asset_id: dataSource.id, relation: 'USES' }],
      changes: ['CREATE', 'UPDATE', 'DELETE'],
    });

    expect(duplicateRes.status(), 'Resource with same name should not be created.').toBe(409);
  });

  test('POST without existing data source', async () => {
    const api = await newApiContext();
    const name = `test-dl-${randSuffix()}`;
    const createPayload: any = {
      name,
      dataSource: '3a0e701c-e527-4c78-8af0-0b9247becac0',
      ...DEFAULT_DATA_LAYER_FIELDS,
    };

    const createRes = await api.post(baseURL + '/dataLayers', { data: createPayload });
    expect(createRes.status()).toBe(400);
  });

  test('PUT should return 409 when updating with an existing name', async () => {
    const api = await newApiContext();

    const getDataLayers = await api.get(baseURL + '/dataLayers?page=1&pageSize=2');
    expect(getDataLayers.status()).toBe(200);
    const dataLayersData = await getDataLayers.json();
    const dataLayers = dataLayersData?.data || dataLayersData;

    expect(dataLayers.length).toBe(2);

    const dataLayer1 = dataLayers[0];
    const dataLayer2 = dataLayers[1];

    const updateRes = await api.put(baseURL + `/dataLayers/${dataLayer1.id}`, {
      data: {
        name: dataLayer2.name,
        dataSource: dataLayer1.dataSource.id,
        ...DEFAULT_DATA_LAYER_FIELDS,
      },
    });

    expect(updateRes.status(), 'Resource with same name should not be updated.').toBe(409);
  });
});

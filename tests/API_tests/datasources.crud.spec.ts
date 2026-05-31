// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import { test, expect } from '@playwright/test';
import { baseURL, newApiContext, __dirname } from './utils/apiClient';
import { validateSchema } from '../contract/schemaValidation';
import { getAssetData } from './utils/checkAssets';
import * as fs from 'fs';

const DEFAULT_SOURCE_CONFIGURATION = {
  type: 'EXTERNAL',
  url: 'https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_50m_populated_places.geojson',
  headers: [],
};

const DEFAULT_SECURITY_CONFIGURATION = {
  type: 'OTHER',
  headers: [],
};

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

test.describe('DataSources CRUD', () => {
  test('POST -> GET -> PUT -> DELETE', async () => {
    const api = await newApiContext();
    const name = `test-ds-${randSuffix()}`;
    const createPayload: any = {
      name,
      sourceConfiguration: DEFAULT_SOURCE_CONFIGURATION,
      securityConfiguration: DEFAULT_SECURITY_CONFIGURATION,
    };
    const createRes = await api.post(baseURL + '/dataSources', { data: createPayload });
    expect(createRes.status()).toBe(201);
    const duplicateRes = await api.post(baseURL + '/dataSources', { data: createPayload });
    const createdJson = await createRes.json();
    const id = createdJson.id;
    if (!id) {
      return;
    }
    const getRes = await api.get(baseURL + `/dataSources/${id}`);
    expect(getRes.status()).toBe(200);

    const createAssetData = await getAssetData(api, baseURL, id);
    expect(createAssetData).toStrictEqual({
      name,
      type: 'DataSource',
      deleted: false,
      lineage: [],
      changes: ['CREATE'],
    });

    const newName = `updated-${name}`;
    const updateRes = await api.put(baseURL + `/dataSources/${id}`, {
      data: {
        ...createPayload,
        name: newName,
        sourceConfiguration: {
          type: 'EXTERNAL',
          url: 'https://localhost:8080/test.geojson',
          headers: [],
        },
      },
    });
    expect(updateRes.status()).toBe(200);

    const updateAssetData = await getAssetData(api, baseURL, id);
    expect(updateAssetData).toStrictEqual({
      name: newName,
      type: 'DataSource',
      deleted: false,
      lineage: [],
      changes: ['CREATE', 'UPDATE'],
    });

    const deleteRes = await api.delete(baseURL + `/dataSources/${id}`);
    expect(deleteRes.status()).toBe(204);

    const deleteAssetData = await getAssetData(api, baseURL, id);
    expect(deleteAssetData).toStrictEqual({
      name: newName,
      type: 'DataSource',
      deleted: true,
      lineage: [],
      changes: ['CREATE', 'UPDATE', 'DELETE'],
    });
    expect(duplicateRes.status(), 'Resource with same name should not be created.').toBe(409);
  });

  test('[P&V-DAT04] - Verify Headers are added correctly', async () => {
    const api = await newApiContext();
    const name = `test-ds-${randSuffix()}`;
    const createPayload: any = {
      name,
      sourceConfiguration: {
        ...DEFAULT_SOURCE_CONFIGURATION,
        headers: [{ key: 'test', value: 'test' }],
      },
      securityConfiguration: {
        ...DEFAULT_SECURITY_CONFIGURATION,
        headers: [{ key: 'test1', value: 'test1' }],
      },
    };
    const createRes = await api.post(baseURL + '/dataSources', { data: createPayload });
    expect(createRes.status()).toBe(201);
    const createdJson = await createRes.json();
    const id = createdJson.id;
    const getRes = await api.get(baseURL + `/dataSources/${id}`);
    const dataSourceSchema = JSON.parse(fs.readFileSync(__dirname + '/../../contract/schemas/dataSource.json', 'utf8'));

    const schemaError = validateSchema(await getRes.json(), dataSourceSchema);
    expect(schemaError).toBeUndefined();

    const deleteRes = await api.delete(baseURL + `/dataSources/${id}`);
    expect(deleteRes.status()).toBe(204);
  });

  test('PUT should return 409 when updating with an existing name', async () => {
    const api = await newApiContext();

    const name1 = `test-ds-${randSuffix()}`;
    const name2 = `test-ds-${randSuffix()}`;
    const payload = {
      sourceConfiguration: DEFAULT_SOURCE_CONFIGURATION,
      securityConfiguration: DEFAULT_SECURITY_CONFIGURATION,
    };

    const createRes1 = await api.post(baseURL + '/dataSources', { data: { ...payload, name: name1 } });
    expect(createRes1.status()).toBe(201);
    const id1 = (await createRes1.json()).id;

    const createRes2 = await api.post(baseURL + '/dataSources', { data: { ...payload, name: name2 } });
    expect(createRes2.status()).toBe(201);
    const id2 = (await createRes2.json()).id;

    const updateRes = await api.put(baseURL + `/dataSources/${id1}`, {
      data: { ...payload, name: name2 },
    });

    await api.delete(baseURL + `/dataSources/${id1}`);
    await api.delete(baseURL + `/dataSources/${id2}`);

    expect(updateRes.status(), 'Resource with same name should not be updated.').toBe(409);
  });

  //TODO below test is skipped
  //need to get correct external oauth to check it
  test.skip('Manage Client Secret on External OAuth2', async () => {
    const api = await newApiContext();
    const name = `test-oauth2-${randSuffix()}`;
    const createPayload: any = {
      name,
      sourceConfiguration: DEFAULT_SOURCE_CONFIGURATION,
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        authServer: 'https://localhost:1233/',
        clientId: 'testId',
        headers: [],
      },
    };
    const createRes = await api.post(baseURL + '/dataSources', {
      data: {
        ...createPayload,
        securityConfiguration: {
          ...createPayload.securityConfiguration,
          clientSecret: `testSecret-${Date.now()}`,
        },
      },
    });
    expect(createRes.status()).toBe(201);
    const createdJson = await createRes.json();
    expect(createdJson.securityConfiguration.clientSecret).toBeUndefined();

    const id = createdJson.id;
    const getRes = await api.get(baseURL + `/dataSources/${id}`);
    expect(getRes.status()).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.securityConfiguration.clientSecret).toBeUndefined();

    const newName = `updated-${name}`;
    const updateRes = await api.put(baseURL + `/dataSources/${id}`, {
      data: {
        ...createPayload,
        name: newName,
        securityConfiguration: {
          ...createPayload.securityConfiguration,
          clientId: 'updatedTestId',
        },
      },
    });
    expect(updateRes.status()).toBe(200);
    const updateJson = await updateRes.json();
    expect(updateJson.securityConfiguration.clientSecret).toBeUndefined();

    const deleteRes = await api.delete(baseURL + `/dataSources/${id}`);
    expect(deleteRes.status()).toBe(204);
  });
});

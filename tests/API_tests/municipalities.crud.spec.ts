// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import { test, expect } from '@playwright/test';
import { newApiContext, baseURL } from './utils/apiClient';
import { getAssetData } from './utils/checkAssets';

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

const DEFAULT_GEOGRAPHICAL_BOUNDARY = {
  minLatitude: -10,
  minLongitude: -10,
  maxLatitude: 10,
  maxLongitude: 10,
};

test.describe('Municipalities CRUD', () => {
  test('POST -> GET by id/name -> PUT -> DELETE', async () => {
    const api = await newApiContext();

    const name = `test-mun-${randSuffix()}`;
    const createPayload: any = {
      name,
      region: 'Test Region',
      geographicalBoundary: DEFAULT_GEOGRAPHICAL_BOUNDARY,
    };

    const createRes = await api.post(baseURL + '/municipalities', { data: createPayload });
    expect(createRes.status()).toBe(201);
    const created = await createRes.json();
    const id = created?.data?.id || created?.id || created?.municipalityId || created?.municipality?.id;

    const getByName = await api.get(baseURL + `/municipalities/name/${encodeURIComponent(name)}`);
    expect(getByName.status()).toBe(200);

    const createAssetData = await getAssetData(api, baseURL, id);
    expect(createAssetData).toStrictEqual({
      name,
      type: 'Municipality',
      deleted: false,
      lineage: [],
      changes: ['CREATE'],
    });

    if (id) {
      const duplicateRes = await api.post(baseURL + '/municipalities', { data: createPayload });
      const getById = await api.get(baseURL + `/municipalities/${id}`);
      expect(getById.status()).toBe(200);

      const newName = `updated-${name}`;
      const updateRes = await api.put(baseURL + `/municipalities/${id}`, {
        data: {
          ...createPayload,
          name: newName,
          region: 'Updated Test Region',
        },
      });
      expect(updateRes.status()).toBe(200);

      const updateAssetData = await getAssetData(api, baseURL, id);
      expect(updateAssetData).toStrictEqual({
        name: newName,
        type: 'Municipality',
        deleted: false,
        lineage: [],
        changes: ['CREATE', 'UPDATE'],
      });

      const deleteRes = await api.delete(baseURL + `/municipalities/${id}`);
      expect(deleteRes.status()).toBe(204);

      const deleteAssetData = await getAssetData(api, baseURL, id);
      expect(deleteAssetData).toStrictEqual({
        name: newName,
        type: 'Municipality',
        deleted: true,
        lineage: [],
        changes: ['CREATE', 'UPDATE', 'DELETE'],
      });

      expect(duplicateRes.status(), 'Resource with same name should not be created.').toBe(409);
    }
  });

  test('PUT should return 409 when updating with an existing name', async () => {
    const api = await newApiContext();

    const name1 = `test-mun-${randSuffix()}`;
    const name2 = `test-mun-${randSuffix()}`;
    const payload = {
      region: 'Test Region',
      geographicalBoundary: DEFAULT_GEOGRAPHICAL_BOUNDARY,
    };

    const createRes1 = await api.post(baseURL + '/municipalities', { data: { ...payload, name: name1 } });
    expect(createRes1.status()).toBe(201);
    const id1 = (await createRes1.json()).id;

    const createRes2 = await api.post(baseURL + '/municipalities', { data: { ...payload, name: name2 } });
    expect(createRes2.status()).toBe(201);
    const id2 = (await createRes2.json()).id;

    const updateRes = await api.put(baseURL + `/municipalities/${id1}`, {
      data: { ...payload, name: name2 },
    });

    await api.delete(baseURL + `/municipalities/${id1}`);
    await api.delete(baseURL + `/municipalities/${id2}`);

    expect(updateRes.status(), 'Resource with same name should not be updated.').toBe(409);
  });
});

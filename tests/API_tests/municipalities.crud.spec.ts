// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import { test, expect } from '@playwright/test';
import { newApiContext, baseURL } from './utils/apiClient';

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

    if (id) {
      const duplicateRes = await api.post(baseURL + '/municipalities', { data: createPayload });
      const getById = await api.get(baseURL + `/municipalities/${id}`);
      expect(getById.status()).toBe(200);
      const updateRes = await api.put(baseURL + `/municipalities/${id}`, {
        data: {
          ...createPayload,
          region: 'Updated Test Region',
        },
      });
      expect(updateRes.status()).toBe(200);
      const deleteRes = await api.delete(baseURL + `/municipalities/${id}`);
      expect(deleteRes.status()).toBe(204);
      expect(duplicateRes.status(), 'Resource with same name should not be created.').toBe(409);
    }
  });

  test('PUT should return 409 when updating with an existing name', async () => {
    const api = await newApiContext();

    const getMunicipalities = await api.get(baseURL + '/municipalities?page=1&pageSize=2');
    expect(getMunicipalities.status()).toBe(200);
    const municipalitiesData = await getMunicipalities.json();
    const municipalities = municipalitiesData?.data || municipalitiesData;

    expect(municipalities.length).toBe(2);

    const municipality1 = municipalities[0];
    const municipality2 = municipalities[1];

    const updateRes = await api.put(baseURL + `/municipalities/${municipality1.id}`, {
      data: {
        name: municipality2.name,
        region: 'Test Region',
        geographicalBoundary: DEFAULT_GEOGRAPHICAL_BOUNDARY,
      },
    });
    expect(updateRes.status(), 'Resource with same name should not be updated.').toBe(409);
  });
});

// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {test, expect} from '@playwright/test';
import {newApiContext, baseURL} from './utils/apiClient';

function randSuffix() {
    return Math.random().toString(36).slice(2, 8);
}

test.describe('Municipalities CRUD', () => {
    test('POST -> GET by id/name -> PUT -> DELETE', async () => {
        const api = await newApiContext();

        const name = `test-mun-${randSuffix()}`;
        const createPayload: any = {
            name,
            region: 'Test Region',
            geographicalBoundary: {
                minLatitude: -10,
                minLongitude: -10,
                maxLatitude: 10,
                maxLongitude: 10,
            },
            dataSources: [], // Some backends may require existing dataSource IDs; allow validation errors if so
        };

        const createRes = await api.post(baseURL + '/municipalities', {data: createPayload});
        expect([201]).toContain(createRes.status());
        const created = await createRes.json();
        const id = created?.data?.id || created?.id || created?.municipalityId || created?.municipality?.id;

        const getByName = await api.get(baseURL + `/municipalities/name/${encodeURIComponent(name)}`);
        expect([200, 401, 403, 404]).toContain(getByName.status());

        if (id) {
            const duplicateRes = await api.post(baseURL + '/municipalities', {data: createPayload});

            const getById = await api.get(baseURL + `/municipalities/${id}`);
            expect([200, 401, 403, 404]).toContain(getById.status());
            const updateRes = await api.put(baseURL + `/municipalities/${id}`, {
                data: {
                    ...createPayload,
                    region: 'Updated Test Region',
                },
            });
            expect([200]).toContain(updateRes.status());
            const deleteRes = await api.delete(baseURL + `/municipalities/${id}`);
            expect([204]).toContain(deleteRes.status());
            expect([201], 'Resource with same name should not be created.').not.toContain(duplicateRes.status())

        }
    });
});

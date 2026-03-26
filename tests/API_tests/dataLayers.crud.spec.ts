// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import {test, expect} from '@playwright/test';
import {__dirname, baseURL, newApiContext} from './utils/apiClient';
import * as fs from "fs";


function randSuffix() {
    return Math.random().toString(36).slice(2, 8);
}

test.describe('DataLayers CRUD', () => {
    const dataSource = JSON.parse(fs.readFileSync(__dirname + '/../../acceptance_setup/temp/dataSources/AT_Airports.json', 'utf8'));
    test('POST -> PUT -> DELETE', async () => {
        const api = await newApiContext();
        const name = `test-dl-${randSuffix()}`;
        const createPayload: any = {
            name,
            "dataSource": dataSource.id,
            "type": "BASE",
            "configuration": {}
        };

        const createRes = await api.post(baseURL + '/dataLayers', {data: createPayload});
        expect(createRes.status()).toBe(201);
        const duplicateRes = await api.post(baseURL + '/dataLayers', {data: createPayload});

        const created = await createRes.json();
        const id = created?.data?.id || created?.id || created?.dataLayerId || created?.dataLayer?.id;
        if (!id) return; // cannot continue without id

        const updateRes = await api.put(baseURL + `/dataLayers/${id}`, {
            data: {
                ...createPayload,
                name: 'Updated name',
            },
        });
        expect(updateRes.status()).toBe(200);

        const deleteRes = await api.delete(baseURL + `/dataLayers/${id}`);
        expect(deleteRes.status()).toBe(204);

        expect(duplicateRes.status(), 'Resource with same name should not be created.').toBe(409);
    });
    test('POST without existing data source', async () => {
        const api = await newApiContext();
        const name = `test-dl-${randSuffix()}`;
        const createPayload: any = {
            name,
            "dataSource": "3a0e701c-e527-4c78-8af0-0b9247becac0",
            "scope": {
                "type": "UNIVERSAL",
            },
            "type": "BASE",
            "configuration": {}
        };

        const createRes = await api.post(baseURL + '/dataLayers', {data: createPayload});
        expect([201]).not.toContain(createRes.status());
    });
});

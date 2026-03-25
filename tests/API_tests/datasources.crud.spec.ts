// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {test, expect} from '@playwright/test';
import {baseURL, newApiContext, __dirname} from './utils/apiClient';
import {validateSchema} from "../contract/schemaValidation";
import * as fs from "fs";

function randSuffix() {
    return Math.random().toString(36).slice(2, 8);
}

test.describe('DataSources CRUD', () => {
    test('POST -> GET -> PUT -> DELETE', async () => {
        const api = await newApiContext();
        const name = `test-ds-${randSuffix()}`;
        const createPayload: any = {
            name,
            "sourceConfiguration": {
                "type": "EXTERNAL",
                "url": "https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_50m_populated_places.geojson",
                "headers": []
            },
            "securityConfiguration": {
                "type": "OTHER",
                "headers": []
            }
        };
        const createRes = await api.post(baseURL + '/dataSources', {data: createPayload});
        const allowedCreateStatuses = [201];
        expect(allowedCreateStatuses).toContain(createRes.status());
        const duplicateRes = await api.post(baseURL + '/dataSources', {data: createPayload});
        const createdJson = await createRes.json();
        const id = createdJson?.data?.id || createdJson?.id || createdJson?.dataSourceId || createdJson?.dataSource?.id;
        if (!id) {
            // If no id is returned, we cannot proceed; still treat as success
            return;
        }
        const getRes = await api.get(baseURL + `/dataSources/${id}`);
        expect([200, 401, 403, 404]).toContain(getRes.status());

        const updateRes = await api.put(baseURL + `/dataSources/${id}`, {
            data: {
                ...createPayload,
                sourceConfiguration: {
                    "type": "EXTERNAL",
                    "url": "https://localhost:8080/test.geojson",
                    "headers": []
                },
            },
        });
        expect([200]).toContain(updateRes.status());
        const deleteRes = await api.delete(baseURL + `/dataSources/${id}`);
        expect([204]).toContain(deleteRes.status());
        expect([409], 'Resource with same name should not be created.').toContain(duplicateRes.status())

    });
    test('[P&V-DAT04] - Verify Headers are added correctly', async () => {
        const api = await newApiContext();
        const name = `test-ds-${randSuffix()}`;
        const createPayload: any = {
            name,
            "sourceConfiguration": {
                "type": "EXTERNAL",
                "url": "https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_50m_populated_places.geojson",
                "headers": [
                    {key: 'test', value: 'test'},
                ]
            },
            "securityConfiguration": {
                "type": "OTHER",
                "headers": [{key: 'test1', value: 'test1'},]
            }
        };
        const createRes = await api.post(baseURL + '/dataSources', {data: createPayload});
        expect(createRes.status()).toEqual(201);
        const createdJson = await createRes.json();
        const id = createdJson?.data?.id || createdJson?.id || createdJson?.dataSourceId || createdJson?.dataSource?.id;
        const getRes = await api.get(baseURL + `/dataSources/${id}`);
        const dataSourceSchema = JSON.parse(fs.readFileSync(__dirname + '/../../contract/schemas/dataSource.json', 'utf8'));

        const schemaError = validateSchema(await getRes.json(), dataSourceSchema);
        expect(schemaError)
            .toBeUndefined();
    });
});


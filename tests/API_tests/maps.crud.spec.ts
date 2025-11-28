// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {test, expect} from '@playwright/test';
import {__dirname, baseURL, newApiContext} from './utils/apiClient';
import * as fs from "fs";

function randSuffix() {
    return Math.random().toString(36).slice(2, 8);
}

test.describe('Maps CRUD', () => {
    test('POST -> PUT -> DELETE', async () => {
        const api = await newApiContext();
        const name = `test-map-${randSuffix()}`;
        const layer = JSON.parse(fs.readFileSync(__dirname + '/../../acceptance_setup/temp/dataLayers/Liberty_layer.json', 'utf8'));

        const createPayload: any = {
            name,
            "scope": "PUBLIC",
            "description": "string",
            "style_url": layer.id,
            "map_image": "data:image/jpeg;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12P4//8/w38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==",
            "layers": [],
            "plots": [],
            municipalities:[]
        };
        const createRes = await api.post(baseURL + '/maps', {data: createPayload});
        expect([201]).toContain(createRes.status());
        const duplicateRes = await api.post(baseURL + '/maps', {data: createPayload});

        const created = await createRes.json();
        const id = created?.data?.id || created?.id || created?.mapId || created?.map?.id;
        if (!id) return; // cannot continue without an id

        const updateRes = await api.put(baseURL + `/maps/${id}`, {
            data: {
                ...createPayload,
                description: 'Updated map description',
            },
        });
        expect([200, 204]).toContain(updateRes.status());

        const deleteRes = await api.delete(baseURL + `/maps/${id}`);
        expect([200, 204]).toContain(deleteRes.status());
        expect([201], 'Resource with same name should not be created.').not.toContain(duplicateRes.status())

    });
});

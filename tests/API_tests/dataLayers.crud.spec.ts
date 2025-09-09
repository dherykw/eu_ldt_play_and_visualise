import {test, expect} from '@playwright/test';
import {__dirname, baseURL, newApiContext} from './utils/apiClient';
import * as fs from "fs";


function randSuffix() {
    return Math.random().toString(36).slice(2, 8);
}

test.describe('DataLayers CRUD', () => {
    const dataSource = JSON.parse(fs.readFileSync(__dirname + '/../../acceptance_setup/temp/dataSources/AT_Airports.json', 'utf8'));
    const municipality = JSON.parse(fs.readFileSync(__dirname + '/../../acceptance_setup/temp/municipalities/MUN_Airports.json', 'utf8'));
    test('POST -> PUT -> DELETE', async () => {
        const api = await newApiContext();
        const name = `test-dl-${randSuffix()}`;
        const createPayload: any = {
            name,
            "dataSource": dataSource.id,
            "scope": {
                "type": "UNIVERSAL",
                "municipality": municipality.id
            },
            "type": "BASE",
            "configuration": {}
        };

        const createRes = await api.post(baseURL + '/dataLayers', {data: createPayload});
        expect([201]).toContain(createRes.status());
        const duplicateRes = await api.post(baseURL + '/dataLayers', {data: createPayload});

        const created = await createRes.json();
        const id = created?.data?.id || created?.id || created?.dataLayerId || created?.dataLayer?.id;
        if (!id) return; // cannot continue without id

        const updateRes = await api.put(baseURL + `/dataLayers/${id}`, {
            data: {
                ...createPayload,
                description: 'Updated description',
            },
        });
        expect([200]).toContain(updateRes.status());

        const deleteRes = await api.delete(baseURL + `/dataLayers/${id}`);
        expect([204]).toContain(deleteRes.status());
        expect([201], 'Resource with same name should not be created.').not.toContain(duplicateRes.status())
    });
    test('POST without existing data source', async () => {
        const api = await newApiContext();
        const name = `test-dl-${randSuffix()}`;
        const createPayload: any = {
            name,
            "dataSource": "3a0e701c-e527-4c78-8af0-0b9247becac0",
            "scope": {
                "type": "UNIVERSAL",
                "municipality": municipality.id
            },
            "type": "BASE",
            "configuration": {}
        };

        const createRes = await api.post(baseURL + '/dataLayers', {data: createPayload});
        expect([201]).not.toContain(createRes.status());
    });
    test('POST without existing municipality', async () => {
        const api = await newApiContext();
        const name = `test-dl-${randSuffix()}`;
        const createPayload: any = {
            name,
            "dataSource": dataSource.id,
            "scope": {
                "type": "UNIVERSAL",
                "municipality": "3a0e701c-e527-4c78-8af0-0b9247becac1"
            },
            "type": "BASE",
            "configuration": {}
        };

        const createRes = await api.post(baseURL + '/dataLayers', {data: createPayload});
        expect([201]).not.toContain(createRes.status());
    });
});

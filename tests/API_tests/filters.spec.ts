// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {test, expect} from '@playwright/test';
import {newApiContext, baseURL} from './utils/apiClient';

const STATUS_OK = 200;
const STATUS_BAD_REQUEST = 400;
const INVALID_FILTERS_MSG = 'Invalid filters format';

const invalidFiltersCases = [
    { name: 'with unknown filter operator', filters: [{"field":"name","op":"unk","value":"val"}] },
    { name: 'with invalid data type', filters: [{"field":"id","op":"lk","value":"val"}] },
    { name: 'without filters array', filters: {"field": "unknown_field", "op": "lk", "value": "val"} },
    { name: 'with invalid filter format', filters: {"test": "unknown_field", "value": "val"} },
    { name: 'with invalid json filter', filters: '"name","op":"lk","value":"val"}]' }
];

const endpoints = [
    {
        name: 'Instances',
        path: '/instances',
        validFilters: [
            {"field": "report_id", "op": "eq", "value": "96708be9-a7a5-4b5b-b4f7-0844ec6b98cb"},
            {"field": "created_at", "op": "gte", "value": "2026-02-28T23:00:00.000Z"},
            {"field": "created_at", "op": "lte", "value": "2026-03-11T22:59:59.999Z"}
        ]
    }
];

async function getWithFilters(endpoint: string, filters?: any[] | any) {
    const api = await newApiContext();
    const params = filters ? {params: {filters: JSON.stringify(filters)}} : undefined;
    return api.get(baseURL + endpoint, params);
}

endpoints.forEach(endpoint => {
    test.describe(endpoint.name, () => {
        test(`GET ${endpoint.path} without filters should return 200`, async () => {
            const response = await getWithFilters(endpoint.path);
            expect(response.status()).toBe(STATUS_OK);
        });

        test(`GET ${endpoint.path} with valid filters should return 200`, async () => {
            const response = await getWithFilters(endpoint.path, endpoint.validFilters);
            expect(response.status()).toBe(STATUS_OK);
        });

        invalidFiltersCases.forEach(testCase => {
            test(`GET ${endpoint.path} ${testCase.name} should return 400`, async () => {
                const response = await getWithFilters(endpoint.path, testCase.filters);
                expect(response.status()).toBe(STATUS_BAD_REQUEST);
                const body = await response.json();
                expect(body.details).toBe(INVALID_FILTERS_MSG);
            });
        });
    });
});

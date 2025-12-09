// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {test, expect} from '@playwright/test';
import {newApiContext} from './utils/apiClient';
import {validateSchema} from "../contract/schemaValidation";

const usedUrl = 'https://ucs-int.ldttoolbox.app/api/v1/experiment-executions/bb1e81c1-f832-4951-b30a-ba4a83ced082'
const dataSchema = {
    "type": "object",
    "required": [
        "id",
        "scenarioId",
        "experimentId",
        "experimentVersion",
        "dataSources",
        "dataModel",
        "status",
        "createdAt",
        "updatedAt"
    ],
    "additionalProperties": true
}

test.describe('Check Use Case & Scenario', () => {
    test('Get Data', async () => {
        const api = await newApiContext();
        const apiResponse = await api.get(usedUrl);
        expect([200]).toContain(apiResponse.status());
        const getData = await apiResponse.json()
        const schemaError = validateSchema(getData, dataSchema);
        expect(schemaError)
            .toBeUndefined();
    });
});

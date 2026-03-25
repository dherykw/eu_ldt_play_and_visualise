// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {test, expect} from '@playwright/test';
import {baseURL, newApiContext} from './utils/apiClient';

function randSuffix() {
    return Math.random().toString(36).slice(2, 8);
}

test.describe('Reports CRUD', () => {
    test('POST -> PUT -> DELETE', async () => {
        const api = await newApiContext();
        const reportName = `test-report-${randSuffix()}`;

        const getMapsRes = await api.get(baseURL + `/maps?page=1&pageSize=5`);
        expect(getMapsRes.status()).toBe(200);
        
        const mapsData = await getMapsRes.json();
        const maps = mapsData?.data || mapsData?.maps || mapsData;
        expect(maps.length, 'Should have at least one map').toBeGreaterThan(0);

        const existingMap = maps.find((map: any) => {
            const layerIds = map.layers?.map((l: any) => l?.layerId).filter(Boolean);
            return layerIds && layerIds.length > 0;
        });
        expect(existingMap, 'Should find a map with at least one layer with layerId').toBeDefined();
        
        const mapId = existingMap.id;
        const layerIds = existingMap.layers?.map((l: any) => l?.layerId).filter(Boolean);
        expect(layerIds.length, 'Map should have at least one layer').toBeGreaterThan(0);

        const createReportPayload: any = {
            name: reportName,
            description: "Test report description",
            scope: "PUBLIC",
            layers: layerIds,
            plots: [],
            frecuency: "DTSTART:20300701T090000Z\nRRULE:FREQ=DAILY;COUNT=1"
        };
        
        const createReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, {data: createReportPayload});
        expect(createReportRes.status()).toBe(201);
        const duplicateReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, {data: createReportPayload});

        const createdReport = await createReportRes.json();
        const reportId = createdReport?.data?.id || createdReport?.id || createdReport?.reportId || createdReport?.report?.id;
        expect(reportId, 'Report ID should be returned').toBeDefined();

        const updateReportRes = await api.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
            data: {
                ...createReportPayload,
                description: 'Updated report description',
            },
        });
        expect(updateReportRes.status()).toBe(200);
        
        const deleteReportRes = await api.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
        expect(deleteReportRes.status()).toBe(204);

        expect(duplicateReportRes.status(), 'Resource with same name should not be created.').toBe(409);
    });
});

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

test.describe('Plots CRUD', () => {
    test('POST -> PUT -> DELETE', async () => {
        const api = await newApiContext();
        const plotName = `test-plot-${randSuffix()}`;

        const filters = [{"field":"name","op":"eq","value":"Pinkie"}];
        const getDataLayersRes = await api.get(baseURL + `/dataLayers?filters=${encodeURIComponent(JSON.stringify(filters))}`);
        expect(getDataLayersRes.status()).toBe(200);
        
        const dataLayersData = await getDataLayersRes.json();
        const dataLayers = dataLayersData?.data || dataLayersData?.dataLayers || dataLayersData;
        expect(dataLayers.length, 'Should find Pinkie dataLayer').toBe(1);

        const existingDataLayer = dataLayers[0];        
        const dataLayerId = existingDataLayer.id;

        const createPlotPayload: any = {
            name: plotName,
            plotType: "BAR_DIAGRAM",
            configuration: {
                values: ["CHANGED", "CAPIN"],
                barStyle: "HORIZONTAL",
                categories: "CITYALT",
                xAxisTitle: "X Title",
                yAxisTitle: "Y Title"
            }
        };
        
        const createPlotRes = await api.post(baseURL + `/dataLayers/${dataLayerId}/plots`, {data: createPlotPayload});
        expect(createPlotRes.status()).toBe(201);
        
        const duplicatePlotRes = await api.post(baseURL + `/dataLayers/${dataLayerId}/plots`, {data: createPlotPayload});

        const createdPlot = await createPlotRes.json();
        const plotId = createdPlot?.data?.id || createdPlot?.id || createdPlot?.plotId || createdPlot?.plot?.id;
        expect(plotId, 'Plot ID should be returned').toBeDefined();

        const updatePlotRes = await api.put(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`, {
            data: {
                ...createPlotPayload,
                name: `${plotName}-updated`,
                configuration: {
                    ...createPlotPayload.configuration,
                    xAxisTitle: "Updated X Title",
                    yAxisTitle: "Updated Y Title"
                }
            },
        });
        expect(updatePlotRes.status()).toBe(200);
        const deletePlotRes = await api.delete(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`);
        expect(deletePlotRes.status()).toBe(204);        

        expect(duplicatePlotRes.status(), 'Resource with same name should not be created.').toBe(409);
    });
});
